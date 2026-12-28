import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Movie, Showtime, Theatre } from "../lib/types";
import { localImage } from "./lib/images";
import { isUpcomingShowtime } from "./lib/showtime-window";
import { createShowtimesCsv } from "./lib/showtimes-csv";
import * as platform from "./scrapers/platform";

/*
 * `npm run update-platform`: the hourly sync with the booking platform (book.fdfs.lk), without reading any cinema website.
 * Cinemas that keep their programme on the platform get exactly the shows it lists (see scrapers/platform.ts); everything else is
 * left as the daily update wrote it. Writes the data files only when what the site shows actually changes, so the hourly GitHub
 * Action commits (and Cloudflare rebuilds) only when a cinema changed something.
 */

const DATA = path.join(process.cwd(), "data");
const read = async <T>(file: string) => JSON.parse(await readFile(path.join(DATA, file), "utf8")) as T;
const write = (file: string, value: unknown) => writeFile(path.join(DATA, file), JSON.stringify(value, null, 2) + "\n");

/** The upcoming showtimes as a set, so the order they were listed in and shows that just started do not count as a change. */
const upcomingSet = (list: Showtime[], now: Date) =>
  list
    .filter((s) => isUpcomingShowtime(s, now))
    .map((s) => JSON.stringify([s.theatreId, s.movieId, s.date, s.time, s.format, s.bookingUrl, s.price ?? null]))
    .sort()
    .join("\n");

async function main() {
  const feed = await platform.loadFeed();
  if (!feed) {
    console.log("booking platform: no feed (BOOKING_FEED_URL unset or unreadable), nothing changed");
    return;
  }
  const [movies, theatres, showtimes] = await Promise.all([read<Movie[]>("movies.json"), read<Theatre[]>("theatres.json"), read<Showtime[]>("showtimes.json")]);
  const now = new Date();
  const before = upcomingSet(showtimes, now);
  const filmsBefore = movies.length;

  const p = platform.applyPlatform(showtimes, theatres, movies, feed);
  for (const m of p.newFilms) if (/^https?:/.test(m.posterUrl)) m.posterUrl = await localImage(m.posterUrl, "posters", m.slug);
  console.log(`booking platform: ${p.listed} showtimes from it at ${p.theatres.length} theatres (${p.replaced} replaced), ${p.newFilms.length} films added, ${p.unmatched} not matched (theatres: ${p.theatres.join(", ") || "none"})`);

  const movieIds = new Set(movies.map((m) => m.id));
  const theatreIds = new Set(theatres.map((t) => t.id));
  const current = showtimes.filter((s) => isUpcomingShowtime(s, now) && movieIds.has(s.movieId) && theatreIds.has(s.theatreId));
  if (upcomingSet(current, now) === before && movies.length === filmsBefore) {
    console.log("booking platform: no change to the listings");
    return;
  }
  await write("showtimes.json", current);
  if (movies.length !== filmsBefore) await write("movies.json", movies);
  await write("meta.json", { showtimesUpdatedAt: now.toISOString() });
  await writeFile(path.join(process.cwd(), "public", "showtimes.csv"), createShowtimesCsv(current, movies, theatres));
  console.log(`booking platform: listings updated, ${current.length} upcoming showtimes`);
}

main().catch((err) => (console.error(err), process.exit(1)));

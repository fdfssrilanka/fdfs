import { mkdir, writeFile, access, readFile } from "node:fs/promises";
import path from "node:path";
import { download } from "./lib/http";
import { ensureSmallPoster, toWebp } from "./lib/images";
import * as scope from "./scrapers/scope";
import * as eap from "./scrapers/eap";
import * as pvr from "./scrapers/pvr";
import * as other from "./scrapers/other";
import * as jp from "./scrapers/jp";
import * as tm from "./scrapers/ticketmaster";
import * as nfc from "./scrapers/nfc";
import * as lite from "./scrapers/lite";
import { deriveSpecs } from "./lib/specs";
import * as bms from "./scrapers/bookmyshow";
import * as tt from "./scrapers/taktikbook";
import * as offersScraper from "./scrapers/offers";
import * as dialus from "./scrapers/dialus";
import { findMovie } from "./lib/match";
import { isUpcomingShowtime } from "./lib/showtime-window";
import { createShowtimesCsv } from "./lib/showtimes-csv";
import { cleanTitle } from "./lib/titles";
import { retireDropped } from "./lib/retire";
import { todayInColombo } from "../lib/format";
import type { Movie, RetiredMovie, Showtime } from "../lib/types";

const DATA = path.join(process.cwd(), "data");
const IMG = path.join(process.cwd(), "public", "images");
const exists = (p: string) => access(p).then(() => true, () => false);

/** Download artwork once, then keep a resized WebP copy under /public/images. */
async function localImage(url: string, dir: "posters" | "backdrops" | "offers", slug: string): Promise<string> {
  const webp = path.join(IMG, dir, `${slug}.webp`);
  if (!url) {
    // The source gave no artwork this time (the film dropped off its "now showing" page but still has sessions,
    // or the image was rejected). Keep the copy we already downloaded instead of blanking the film's poster.
    if (!(await exists(webp))) return "";
    if (dir === "posters") await ensureSmallPoster(webp);
    return `/images/${dir}/${slug}.webp`;
  }
  if (dir === "posters" && (await exists(webp))) await ensureSmallPoster(webp);
  if (!(await exists(webp))) {
    await mkdir(path.dirname(webp), { recursive: true });
    const ext = path.extname(new URL(url).pathname).toLowerCase() || ".jpg";
    const raw = path.join(IMG, dir, `${slug}${ext}`);
    if (!(await download(url, raw))) return console.warn("image failed", url), "";
    try {
      await toWebp(raw, dir);
    } catch (err) {
      console.warn("image convert failed", url, (err as Error).message);
      return "";
    }
  }
  return `/images/${dir}/${slug}.webp`;
}

async function main() {
  const [s, e, j, t, n] = [await scope.scrape(), await eap.scrape(), await jp.scrape(), await tm.scrape(), await nfc.scrape()];
  const ttTheatres = await tt.scrape();
  const movies: Movie[] = [...s.movies];
  const showtimes: Showtime[] = [...s.showtimes];
  const listings = [];

  /** Reuse a movie another site already lists (filling its gaps), otherwise add it. Returns the id to use. */
  const adopt = (m: Movie): string => {
    const match = findMovie(movies, m.title, m.slug);
    if (!match) {
      let slug = m.slug;
      while (movies.some((x) => x.slug === slug)) slug += "-2";
      movies.push({ ...m, slug });
      return m.id;
    }
    match.certificate ||= m.certificate;
    match.runtimeMin ||= m.runtimeMin;
    match.trailerUrl ||= m.trailerUrl;
    match.director ||= m.director;
    match.synopsis ||= m.synopsis;
    match.posterUrl ||= m.posterUrl;
    match.backdropUrl ||= m.backdropUrl;
    match.releaseDate ||= m.releaseDate;
    if (!match.genres.length) match.genres = m.genres;
    if (!match.cast.length) match.cast = m.cast;
    return match.id;
  };

  for (const src of [j, t]) {
    const ids = new Map(src.movies.map((m) => [m.id, adopt(m)]));
    for (const st of src.showtimes) showtimes.push({ ...st, movieId: ids.get(st.movieId) ?? st.movieId });
  }

  // EAP: movies it also shares with other cinemas reuse them; its showtimes follow the same ids.
  {
    const ids = new Map<string, string>();
    for (const m of e.movies) {
      const { eapCid, ...movie } = m;
      void eapCid;
      ids.set(m.id, adopt({ ...movie, slug: `${movie.slug}-eap` }));
    }
    for (const st of e.showtimes) showtimes.push({ ...st, movieId: ids.get(st.movieId) ?? st.movieId });
    for (const l of e.listings) listings.push({ ...l, movieId: ids.get(l.movieId) ?? l.movieId });
  }

  // A source that is challenged by Cloudflare can't be refreshed. Keep the sessions we collected from it
  // last time that have not elapsed yet, rather than dropping the whole chain from the site.
  const blockedTheatres = new Set([...(s.blocked ? s.theatres : []), ...(e.blocked ? e.theatres : [])].map((th) => th.id));
  if (blockedTheatres.size) {
    const previous: Showtime[] = await readFile(path.join(DATA, "showtimes.json"), "utf8").then(JSON.parse, () => []);
    const kept = previous.filter((st) => blockedTheatres.has(st.theatreId) && isUpcomingShowtime(st));
    showtimes.push(...kept);
    console.warn(`blocked sources (${[s.blocked && "Scope", e.blocked && "EAP"].filter(Boolean).join(", ")}): kept ${kept.length} not-yet-elapsed sessions from the previous collection`);
  }

  for (const m of movies) {
    m.title = cleanTitle(m.title);
    m.posterUrl = await localImage(m.posterUrl, "posters", m.slug);
    m.backdropUrl = await localImage(m.backdropUrl, "backdrops", m.slug);
  }
  const offers = await offersScraper.scrape();
  for (const o of offers) o.imageUrl = await localImage(o.imageUrl, "offers", o.id);

  const featured = movies.filter((m) => m.status === "now_showing" && m.backdropUrl && m.trailerUrl).slice(0, 5);
  featured.forEach((m) => (m.featured = true));

  const theatres = [...s.theatres, ...e.theatres, ...pvr.theatres, ...j.theatres, ...t.theatres, ...other.theatres];
  for (const th of theatres) {
    const extra = n.enrich[th.id];
    if (!extra) continue;
    th.phone ||= extra.phone;
    th.details ||= extra.details;
  }

  // TakTikBook knows some of the directory-only cinemas better (full address, phone, online booking).
  const words = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/).filter((w) => w.length >= 3 && !["cinema", "new", "the"].includes(w));
  for (const th of n.theatres) {
    const hit = ttTheatres.find((x) => th.address.toLowerCase().includes(x.city.toLowerCase()) && words(x.name).some((w) => words(th.name).includes(w)));
    if (!hit) continue;
    if (hit.address.length > th.address.length) th.address = `${hit.address}, ${hit.city}`;
    th.phone ||= hit.phone;
    if (hit.online) {
      th.cinemaId = "taktikbook";
      th.bookingUrl = `https://www.taktikbook.lk/theater/${hit.slug}`;
    }
  }

  // Cross-check directory-only cinemas against a second directory: same phone number, or same town and a shared name word.
  const dl = await dialus.scrape();
  const digits = (p: string) => p.replace(/\D/g, "").replace(/^94/, "0").slice(-10);
  const nameWords = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/).filter((w) => w.length >= 3 && !["cinema", "cinemas", "theatre", "theater", "the", "new"].includes(w));
  let confirmed = 0;
  for (const th of [...n.theatres, ...theatres]) {
    if (th.source !== "nfc") continue;
    const town = th.address.split(",")[0].toLowerCase();
    const hit = dl.find((d) => (th.phone && d.phone && digits(th.phone) === d.phone) || (d.town.toLowerCase().includes(town) && nameWords(d.name).some((w) => nameWords(th.name).includes(w))));
    if (!hit) continue;
    th.confirmed = true;
    confirmed++;
    if (hit.address.length > th.address.length + 8 && hit.address.toLowerCase().includes(town)) th.address = hit.address.replace(/,?\s*Sri Lanka\.?$/i, "");
    th.phone ||= `+94${hit.phone.replace(/^0/, "")}`;
  }
  console.log(`directory cross-check: ${confirmed} of ${n.theatres.length} directory-only cinemas matched a second directory (${dl.length} entries read)`);

  const allTheatres = deriveSpecs(lite.applyLite([...theatres, ...n.theatres]));
  const b = bms.applyBms(allTheatres, showtimes, movies);
  console.log(`BookMyShow snapshot: ${b.added} showtimes at ${b.theatresWith} theatres (${b.skippedHasOwnTimes} already have their own times, ${b.extended} sessions added after their last date); no page for: ${b.unmatchedMovies.join(", ")}`);
  // Films only BookMyShow lists arrive with a poster URL on BookMyShow; keep a resized WebP copy like every other poster.
  for (const m of movies) if (/^https?:/.test(m.posterUrl)) m.posterUrl = await localImage(m.posterUrl, "posters", m.slug);

  const movieIds = new Set(movies.map((movie) => movie.id));
  const theatreIds = new Set(allTheatres.map((theatre) => theatre.id));
  const currentShowtimes = showtimes.filter((showtime) => isUpcomingShowtime(showtime) && movieIds.has(showtime.movieId) && theatreIds.has(showtime.theatreId));
  console.log(`showtime list: ${showtimes.length - currentShowtimes.length} expired or unmatched sessions omitted`);

  const out = {
    "movies.json": movies,
    "cinemas.json": [s.cinema, e.cinema, pvr.cinema, j.cinema, t.cinema, ...other.cinemas.filter((c) => c.id !== "lite"), lite.cinema, bms.cinema, n.cinema, tt.cinema],
    "theatres.json": allTheatres,
    "showtimes.json": currentShowtimes,
    "listings.json": [...listings, ...lite.LISTINGS],
    "offers.json": offers,
  };
  await mkdir(DATA, { recursive: true });
  // Films that dropped out of the list keep a page that says so (see scripts/lib/retire.ts); read the old files before they are overwritten.
  const readJson = <T>(file: string, fallback: T) => readFile(path.join(DATA, file), "utf8").then((t) => JSON.parse(t) as T, () => fallback);
  const previousMovies = await readJson<Movie[]>("movies.json", []);
  const previousRetired = await readJson<RetiredMovie[]>("retired-movies.json", []);
  const previousMeta = await readJson<{ showtimesUpdatedAt?: string }>("meta.json", {});
  const now = new Date();
  const lastSeen = previousMeta.showtimesUpdatedAt ? todayInColombo(new Date(previousMeta.showtimesUpdatedAt)) : todayInColombo(now);
  const retired = retireDropped(previousMovies, movies, previousRetired, lastSeen, todayInColombo(now));
  console.log(`retired films: ${retired.length} kept (${retired.filter((r) => r.successor).length} redirect to a renamed page)`);
  const files: Record<string, unknown> = { ...out, "retired-movies.json": retired, "meta.json": { showtimesUpdatedAt: now.toISOString() } };
  for (const [f, v] of Object.entries(files)) await writeFile(path.join(DATA, f), JSON.stringify(v, null, 2) + "\n");
  await writeFile(path.join(process.cwd(), "public", "showtimes.csv"), createShowtimesCsv(currentShowtimes, movies, allTheatres));
  console.log(`${movies.length} movies, ${out["theatres.json"].length} theatres, ${currentShowtimes.length} upcoming showtimes, ${listings.length} listings, ${offers.length} offers`);
}

main().catch((err) => (console.error(err), process.exit(1)));

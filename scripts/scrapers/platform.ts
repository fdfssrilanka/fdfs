import type { Movie, Showtime, Theatre } from "../../lib/types";

/** Same as lib/data.ts's slugify (that module loads the site's data files, which a script must not import). */
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/*
 * The booking platform (book.fdfs.lk, the separate fdfs-book project). Cinemas that sell seats through it keep their programme
 * there, and it publishes a feed of their shows; this puts those shows on fdfs.lk with a Book link to its booking page.
 *
 * Off unless BOOKING_FEED_URL is set (https://book.fdfs.lk/api/feed/fdfs, or http://localhost:3002/api/feed/fdfs for a preview on
 * this computer). With it unset nothing here runs and fdfs.lk is exactly as before.
 *
 * For every theatre the feed speaks for (`theatres`: its cinema keeps its programme on the platform), the platform is the source:
 * the showtimes read from the cinema's own website or BookMyShow are dropped and the feed's shows are listed instead, so what a
 * cinema adds, moves or cancels there is what fdfs.lk shows. A film fdfs.lk does not list yet is added from the feed's details.
 * Every other theatre is left exactly as it was.
 *
 * Runs in the daily update (scripts/update-data.ts) and on its own every hour (scripts/update-platform.ts).
 */

export interface FeedShow {
  id: string;
  url: string;
  theatre: string;
  film: string | null;
  key: string | null;
  date: string;
  time: string;
  format: string;
  /** Lowest ticket price in LKR cents. */
  price: number | null;
  /** Set when the film is not on fdfs.lk yet (the cinema added it on the platform). */
  new_film?: FeedFilm | null;
}

export interface FeedFilm {
  title: string;
  language: string;
  runtime_min: number | null;
  rating: string | null;
  poster_url: string | null;
  synopsis: string | null;
}

export interface Feed {
  /** fdfs.lk theatre ids whose programme the platform keeps. Null from an older feed that did not say: then the theatres it has shows for. */
  theatres: string[] | null;
  shows: FeedShow[];
}

const isShow = (s: unknown): s is FeedShow => {
  const x = s as Partial<FeedShow> | null;
  return !!x && typeof x.url === "string" && typeof x.theatre === "string" && typeof x.format === "string" && /^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) && /^\d{2}:\d{2}$/.test(String(x.time));
};

/** The feed, or null when it is not configured or cannot be read (the site then keeps every cinema's own times and links). */
export async function loadFeed(): Promise<Feed | null> {
  const feedUrl = process.env.BOOKING_FEED_URL?.trim();
  if (!feedUrl) return null;
  try {
    const res = await fetch(feedUrl, { headers: { Accept: "application/json", "User-Agent": "fdfs.lk-bot/1.0 (+https://fdfs.lk; movie showtime aggregator)" }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { shows?: unknown; theatres?: unknown };
    if (!Array.isArray(body.shows)) throw new Error("no `shows` list in the feed");
    // A link comes from the feed, so it may only point at the platform that published it: never anywhere else.
    const origin = new URL(feedUrl).origin;
    const shows = body.shows.filter(isShow).filter((s) => {
      try {
        return new URL(s.url).origin === origin;
      } catch {
        return false;
      }
    });
    const theatres = Array.isArray(body.theatres) ? body.theatres.filter((t): t is string => typeof t === "string") : null;
    console.log(`booking platform feed: ${shows.length} shows, ${theatres?.length ?? "unlisted"} theatres (${feedUrl})`);
    return { theatres, shows };
  } catch (err) {
    console.warn(`booking platform feed unreadable, cinemas keep their own links: ${(err as Error).message} (${feedUrl})`);
    return null;
  }
}

export interface PlatformResult {
  /** Theatres whose showtimes now come only from the platform. */
  theatres: string[];
  /** Showtimes from the cinemas' own sites dropped for those theatres. */
  replaced: number;
  /** Showtimes listed from the feed. */
  listed: number;
  /** Films added because only the platform lists them (their posterUrl may still be a web address to download). */
  newFilms: Movie[];
  /** Shows at a theatre fdfs.lk does not list, or for a film it cannot name. */
  unmatched: number;
}

const isUrl = (u: string | null | undefined): u is string => !!u && /^https:\/\//i.test(u);

/** Make the platform the source for the theatres it keeps (in place: `showtimes` and `movies` are changed). */
export function applyPlatform(showtimes: Showtime[], theatres: Theatre[], movies: Movie[], feed: Feed): PlatformResult {
  const theatreIds = new Set(theatres.map((t) => t.id));
  const movieIds = new Set(movies.map((m) => m.id));
  const idBySlug = new Map(movies.map((m) => [m.slug, m.id]));
  const managed = new Set((feed.theatres ?? feed.shows.map((f) => f.theatre)).filter((id) => theatreIds.has(id)));
  const result: PlatformResult = { theatres: [...managed].sort(), replaced: 0, listed: 0, newFilms: [], unmatched: 0 };

  // The platform is the source for these theatres: what was read from the cinema's own site goes.
  for (let i = showtimes.length - 1; i >= 0; i--) {
    if (managed.has(showtimes[i].theatreId)) {
      showtimes.splice(i, 1);
      result.replaced++;
    }
  }

  const seen = new Set<string>();
  for (const f of feed.shows) {
    if (!managed.has(f.theatre)) {
      result.unmatched++;
      continue;
    }
    const movieId = filmFor(f, movieIds, idBySlug, movies, result);
    if (!movieId) {
      result.unmatched++;
      continue;
    }
    const key = `${f.theatre}|${movieId}|${f.date}|${f.time}|${f.format}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const price = f.price ? Math.round(f.price) / 100 : undefined;
    showtimes.push({ movieId, theatreId: f.theatre, date: f.date, time: f.time, format: f.format, bookingUrl: f.url, ...(price ? { price } : {}) });
    result.listed++;
  }
  return result;
}

/** fdfs.lk's id for the show's film: the one it was copied from, the one it is linked to, or a film added from the feed's details. */
function filmFor(f: FeedShow, movieIds: Set<string>, idBySlug: Map<string, string>, movies: Movie[], result: PlatformResult): string | undefined {
  const fromKey = f.key?.split("|")[1];
  if (fromKey && movieIds.has(fromKey)) return fromKey;
  if (f.film && idBySlug.has(f.film)) return idBySlug.get(f.film);
  const film = f.new_film;
  const slug = film?.title ? slugify(film.title) : "";
  if (!film || !slug) return undefined;
  // The same title already listed (another cinema shows it, or it was added from the feed before): one page for the film.
  const existing = idBySlug.get(slug);
  if (existing) return existing;
  const movie: Movie = {
    id: `book-${slug}`,
    slug,
    title: film.title.trim(),
    language: film.language ?? "",
    genres: [],
    runtimeMin: typeof film.runtime_min === "number" && film.runtime_min > 0 ? film.runtime_min : null,
    certificate: film.rating ?? "",
    releaseDate: "",
    status: "now_showing",
    featured: false,
    synopsis: film.synopsis ?? "",
    cast: [],
    director: "",
    posterUrl: isUrl(film.poster_url) ? film.poster_url : "",
    backdropUrl: "",
    trailerUrl: "",
  };
  movies.push(movie);
  movieIds.add(movie.id);
  idBySlug.set(slug, movie.id);
  result.newFilms.push(movie);
  return movie.id;
}

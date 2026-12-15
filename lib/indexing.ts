import { getMoviesByLanguage, getShowtimesForMovie, getTheatresByCity, hasShowtimes } from "./data";
import type { Movie, Theatre } from "./types";

/**
 * Which pages are worth a place in Google's index.
 *
 * A page with none of our showtimes on it is mostly the site header and footer, and Search Console showed Google
 * declining exactly those ("Crawled/Discovered - currently not indexed") while the pages that carried real times were kept.
 * Pages that fail these tests stay reachable for visitors (noindex, follow) and are left out of the sitemap, so Google
 * spends its crawl on the pages that say something. They come back on their own as soon as they have showtimes.
 */

/** Metadata `robots` value: undefined (the default, indexable) when the page is worth indexing, otherwise noindex but still followed. */
export const robotsFor = (indexable: boolean) => (indexable ? undefined : ({ index: false, follow: true } as const));

/** Has sessions, or is a real coming-soon page (it has a synopsis to read). */
export const movieIndexable = (m: Movie) => getShowtimesForMovie(m.id).length > 0 || (m.status === "coming_soon" && m.synopsis.length >= 80);

/** A theatre page earns its place with showtimes. Directory-only cinemas (an address and a phone number) do not. */
export const theatreIndexable = (t: Theatre) => hasShowtimes(t.id);

/** A town page lists its cinemas' show times; with none it only repeats the address already on each theatre page. */
export const townIndexable = (theatres: Theatre[]) => theatres.some((t) => hasShowtimes(t.id));

/** A city or district is a real directory page once it has show times or at least three cinemas to compare. */
export const cityIndexable = (name: string) => {
  const theatres = getTheatresByCity(name);
  return theatres.length >= 3 || townIndexable(theatres);
};

/** Genre and language lists need at least three films people can actually go to see. */
export const listIndexable = (movies: Movie[]) => movies.filter(movieIndexable).length >= 3;
export const languageIndexable = (lang: string) => listIndexable(getMoviesByLanguage(lang));

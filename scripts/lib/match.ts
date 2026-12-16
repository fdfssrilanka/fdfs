import type { Movie } from "../../lib/types";

/** A release year ("1992"), which a cinema may add to a re-release's title ("Annamalai – 1992") while another leaves it off. */
const YEAR = /^(19|20[0-2])\d\d$/;
const DROP = new Set(["i", "sinhala", "tamil", "hindi", "english", "2026", "eap", "imax", "2d", "3d"]);

/** Comparable key from a slug: drops language/format suffixes so "jailer-2-tamil" and "jailer-2" meet, and a year ("annamalai-1992-tamil" and "annamalai"). */
export const slugBase = (slug: string) =>
  slug.split("-").filter((t, i) => t && !DROP.has(t) && !(i > 0 && YEAR.test(t))).join("-");

const titleKey = (t: string) =>
  t.replace(/\([^)]*\)/g, "").replace(/\s[–—-]\s*(19|20[0-2])\d\d\b/g, "").replace(/[^\x00-\x7F]/g, " ").toLowerCase().replace(/\b(i|imax|2d|3d|sinhala|tamil|hindi|english)\b/g, " ").replace(/[^a-z0-9]/g, "");

/** Every movie already known under another site's naming (an edition per language or format can share a title). */
export function findMovies(movies: Movie[], title: string, slug: string): Movie[] {
  const base = slugBase(slug);
  const tk = titleKey(title);
  return movies.filter((m) => (tk && titleKey(m.title) === tk) || slugBase(m.slug) === base);
}

/** Find the movie already known under another site's naming, preferring the plain (non-IMAX) edition. */
export function findMovie(movies: Movie[], title: string, slug: string): Movie | undefined {
  const hits = findMovies(movies, title, slug);
  return hits.find((m) => !/imax/i.test(m.slug)) ?? hits[0];
}

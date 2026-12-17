import { existsSync } from "node:fs";
import path from "node:path";
import { addDays } from "../../lib/format";
import type { Movie, RetiredMovie } from "../../lib/types";
import { cleanTitle } from "./titles";

/** How long a film that left the cinemas keeps its page. After that the address goes back to a 404. */
export const KEEP_DAYS = 180;

const NOISE = /\b(imax|3d|2d|4dx|eap|encore|hindi|tamil|sinhala|english|japanese|arabic|dubbed)\b/g;

/** The same film under another page name comes out the same: "Kotu - කොටු" and "Kotu" are both "kotu". Titles with no Latin letters give "". */
export const titleKey = (title: string) => cleanTitle(title).toLowerCase().replace(NOISE, " ").replace(/[^a-z0-9]+/g, "");

/** Points each retired film at the film now listed under another page name, if there is one. */
export function linkSuccessors(retired: RetiredMovie[], current: Movie[]): RetiredMovie[] {
  return retired.map((r) => {
    const out: RetiredMovie = { ...r };
    delete out.successor;
    const key = titleKey(r.title);
    if (key.length < 3) return out;
    const hit = current.find((m) => titleKey(m.title) === key && (!m.language || !r.language || m.language === r.language));
    if (hit) out.successor = hit.slug;
    return out;
  });
}

const toRetired = (m: Movie, lastListed: string): RetiredMovie => ({
  slug: m.slug,
  title: m.title,
  language: String(m.language ?? ""),
  genres: m.genres ?? [],
  runtimeMin: m.runtimeMin ?? null,
  certificate: m.certificate ?? "",
  releaseDate: m.releaseDate ?? "",
  synopsis: m.synopsis ?? "",
  cast: m.cast ?? [],
  director: m.director ?? "",
  // Only a poster file we still have: a missing one would show as a broken image.
  posterUrl: m.posterUrl?.startsWith("/") && existsSync(path.join(process.cwd(), "public", m.posterUrl)) ? m.posterUrl : "",
  lastListed,
});

/**
 * Called by update-data with the film list before and after a refresh. Films that dropped out are added (dated by the last
 * refresh that still had them), films that came back are removed, old ones expire, and successors are worked out again.
 */
export function retireDropped(previous: Movie[], next: Movie[], retired: RetiredMovie[], lastSeen: string, today: string): RetiredMovie[] {
  const live = new Set(next.map((m) => m.slug));
  const kept = retired.filter((r) => !live.has(r.slug));
  const known = new Set(kept.map((r) => r.slug));
  for (const m of previous) if (!live.has(m.slug) && !known.has(m.slug)) kept.push(toRetired(m, lastSeen));
  const cutoff = addDays(today, -KEEP_DAYS);
  return linkSuccessors(kept.filter((r) => r.lastListed >= cutoff), next).sort((a, b) => b.lastListed.localeCompare(a.lastListed) || a.slug.localeCompare(b.slug));
}

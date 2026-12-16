import { getMovies, getTheatreById } from "@/lib/data";
import { MAX_SAVED_PER_KIND } from "./config";
import { query } from "./db";

export type SavedKind = "movie" | "theatre";
export interface SavedLists {
  movie: string[];
  theatre: string[];
}

export const isKind = (v: unknown): v is SavedKind => v === "movie" || v === "theatre";

/** Only ids the catalogue knows are stored, so the table can't be filled with arbitrary text. */
function known(kind: SavedKind, ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const valid = kind === "movie" ? new Set(getMovies().map((m) => m.id)) : null;
  const ok = (id: unknown): id is string => typeof id === "string" && id.length <= 120 && (valid ? valid.has(id) : !!getTheatreById(id));
  return [...new Set(ids.filter(ok))].slice(0, MAX_SAVED_PER_KIND);
}

export async function getSaved(memberId: number): Promise<SavedLists> {
  const rows = await query<{ kind: SavedKind; item_id: string }>("SELECT kind, item_id FROM member_saved WHERE member_id = $1 ORDER BY saved_at", [memberId]);
  const out: SavedLists = { movie: [], theatre: [] };
  for (const r of rows) out[r.kind].push(r.item_id);
  return out;
}

export async function setSaved(memberId: number, kind: SavedKind, id: string, on: boolean): Promise<boolean> {
  if (known(kind, [id]).length === 0) return false;
  if (on) {
    await query(
      `INSERT INTO member_saved (member_id, kind, item_id)
       SELECT $1::int, $2::text, $3::text
       WHERE (SELECT count(*) FROM member_saved WHERE member_id = $1::int AND kind = $2::text) < $4::int
       ON CONFLICT DO NOTHING`,
      [memberId, kind, id, MAX_SAVED_PER_KIND],
    );
  } else {
    await query("DELETE FROM member_saved WHERE member_id = $1 AND kind = $2 AND item_id = $3", [memberId, kind, id]);
  }
  return true;
}

/** Adds what a visitor saved before signing in to their account, then returns everything they have saved. */
export async function mergeSaved(memberId: number, incoming: Partial<Record<SavedKind, unknown>>): Promise<SavedLists> {
  for (const kind of ["movie", "theatre"] as const) {
    const ids = known(kind, incoming[kind]);
    if (ids.length) {
      await query(
        "INSERT INTO member_saved (member_id, kind, item_id) SELECT $1::int, $2::text, x FROM unnest($3::text[]) AS x ON CONFLICT DO NOTHING",
        [memberId, kind, ids],
      );
    }
  }
  return getSaved(memberId);
}

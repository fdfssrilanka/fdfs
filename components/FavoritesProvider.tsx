"use client";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { HINT_COOKIE } from "@/lib/accounts/config";
import { trackEvent } from "@/lib/track";

export type SavedKind = "theatre" | "movie";
const KEYS: Record<SavedKind, string> = { theatre: "fdfs-saved-theatres", movie: "fdfs-saved-movies" };
/** Set by the sign-in and sign-up forms: on the next page load, add this browser's saved items to the account once. */
export const MERGE_FLAG = "fdfs-merge-saved";
/** A movie the visitor tried to save before they had an account: kept here while they register, then saved on the way back. */
const PENDING_SAVE = "fdfs-pending-save";
const PENDING_MS = 60 * 60 * 1000;
const PROMPT_SEEN = "fdfs-save-prompt"; // sessionStorage: ask at most once per visit
const PROMPT_SNOOZE = "fdfs-save-prompt-until"; // localStorage: "Not now" stays quiet for two weeks
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

type Lists = Record<SavedKind, string[]>;

interface Ctx {
  ids: (kind: SavedKind) => string[];
  has: (kind: SavedKind, id: string) => boolean;
  /** Returns false when nothing was saved because the visitor was sent to register first. */
  toggle: (kind: SavedKind, id: string) => boolean;
  total: number;
  /** Visitor accounts are switched on for this site. */
  accounts: boolean;
  /** The signed-in member, once the server has confirmed it. */
  member: { name: string } | null;
  /** Show the "create an account to keep this" note. */
  prompt: boolean;
  dismissPrompt: (snooze: boolean) => void;
}

const Context = createContext<Ctx>({ ids: () => [], has: () => false, toggle: () => true, total: 0, accounts: false, member: null, prompt: false, dismissPrompt: () => {} });
export const useFavorites = () => useContext(Context);

const read = (key: string): string[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

const write = (kind: SavedKind, list: string[]) => {
  try {
    localStorage.setItem(KEYS[kind], JSON.stringify(list));
  } catch {}
};

const hasHint = () => document.cookie.split("; ").includes(`${HINT_COOKIE}=1`);
const clearHint = () => {
  document.cookie = `${HINT_COOKIE}=; Max-Age=0; path=/`;
};

interface Synced {
  name: string;
  movie: string[];
  theatre: string[];
}
let inflight: Promise<Synced | null> | undefined;

/**
 * Asks the server for this member's saved lists. Right after sign-in (the merge flag) it first sends what this browser had saved.
 * One request is shared by everything that asks at the same moment (React runs effects twice in development).
 * Returns null when not signed in (the stale marker is cleared) or when the server can't be reached.
 */
function syncAccount(local: Lists): Promise<Synced | null> {
  inflight ??= (async () => {
    try {
      const merge = localStorage.getItem(MERGE_FLAG) === "1";
      const res = await fetch("/api/saved", merge ? { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(local) } : undefined);
      if (res.status === 401) {
        clearHint();
        localStorage.removeItem(MERGE_FLAG);
        return null;
      }
      if (!res.ok) return null;
      const d = (await res.json()) as { name?: string; movie?: string[]; theatre?: string[] };
      if (merge) localStorage.removeItem(MERGE_FLAG);
      return { name: d.name ?? "", movie: d.movie ?? [], theatre: d.theatre ?? [] };
    } catch {
      return null;
    } finally {
      inflight = undefined;
    }
  })();
  return inflight;
}

/** The movie waiting for an account, if the visitor registered within the last hour. Read once. */
function takePending(): { kind: SavedKind; id: string } | null {
  try {
    const raw = localStorage.getItem(PENDING_SAVE);
    localStorage.removeItem(PENDING_SAVE);
    const p = raw ? (JSON.parse(raw) as { kind?: string; id?: string; at?: number }) : null;
    if (!p || (p.kind !== "movie" && p.kind !== "theatre") || typeof p.id !== "string" || Date.now() - (p.at ?? 0) > PENDING_MS) return null;
    return { kind: p.kind, id: p.id };
  } catch {
    return null;
  }
}

/** On sign-out the saved lists belong to the account, not to this browser, so a shared computer doesn't keep them. */
export function forgetLocalSaved() {
  try {
    for (const k of Object.values(KEYS)) localStorage.removeItem(k);
    localStorage.removeItem(MERGE_FLAG);
  } catch {}
  clearHint();
}

/**
 * Saved theatres and movies. Guests keep them in this browser (localStorage). Signed-in members keep them in their account,
 * with this browser holding a copy so the hearts show instantly.
 */
export default function FavoritesProvider({ accounts = false, children }: { accounts?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const [saved, setSaved] = useState<Lists>({ theatre: [], movie: [] });
  const [member, setMember] = useState<{ name: string } | null>(null);
  const [prompt, setPrompt] = useState(false);
  const savedRef = useRef(saved);
  const memberRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const adopt = useCallback((next: Lists) => {
    savedRef.current = next;
    setSaved(next);
    write("theatre", next.theatre);
    write("movie", next.movie);
  }, []);

  useEffect(() => {
    const local: Lists = { theatre: read(KEYS.theatre), movie: read(KEYS.movie) };
    savedRef.current = local;
    setSaved(local);

    const sync = (e: StorageEvent) => {
      const kind = (Object.keys(KEYS) as SavedKind[]).find((k) => KEYS[k] === e.key);
      if (!kind) return;
      const next = { ...savedRef.current, [kind]: read(KEYS[kind]) };
      savedRef.current = next;
      setSaved(next);
    };
    window.addEventListener("storage", sync);

    let stale = false;
    if (accounts && hasHint()) {
      syncAccount(local).then((r) => {
        if (stale || !r) return;
        memberRef.current = true;
        setMember({ name: r.name });
        let lists: Lists = { movie: r.movie, theatre: r.theatre };
        // They came here from "Save movie" before having an account: save it now.
        const p = takePending();
        if (p && !lists[p.kind].includes(p.id)) {
          lists = { ...lists, [p.kind]: [...lists[p.kind], p.id] };
          fetch("/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: p.kind, id: p.id, on: true }) }).catch(() => {});
        }
        adopt(lists);
      });
    }
    return () => {
      stale = true;
      window.removeEventListener("storage", sync);
    };
  }, [accounts, adopt]);

  const dismissPrompt = useCallback((snooze: boolean) => {
    clearTimeout(timer.current);
    setPrompt(false);
    if (snooze) {
      try {
        localStorage.setItem(PROMPT_SNOOZE, String(Date.now() + SNOOZE_MS));
      } catch {}
    }
  }, []);

  const maybePrompt = useCallback(() => {
    try {
      if (sessionStorage.getItem(PROMPT_SEEN) || Date.now() < Number(localStorage.getItem(PROMPT_SNOOZE) ?? 0)) return;
      sessionStorage.setItem(PROMPT_SEEN, "1");
    } catch {}
    setPrompt(true);
    timer.current = setTimeout(() => setPrompt(false), 15_000);
  }, []);

  const toggle = useCallback(
    (kind: SavedKind, id: string) => {
      const list = savedRef.current[kind];
      const on = !list.includes(id);
      // Saving a movie takes an account (once accounts are switched on): guests go to register with their email, and the movie is saved when they come back.
      if (on && kind === "movie" && accounts && !memberRef.current && !hasHint()) {
        try {
          localStorage.setItem(PENDING_SAVE, JSON.stringify({ kind, id, at: Date.now() }));
        } catch {}
        trackEvent("save_needs_account", { movie_id: id, page_path: location.pathname });
        router.push(`/account/sign-up?why=save&next=${encodeURIComponent(location.pathname + location.search)}`);
        return false;
      }
      const next = on ? [...list, id] : list.filter((x) => x !== id);
      savedRef.current = { ...savedRef.current, [kind]: next };
      setSaved(savedRef.current);
      write(kind, next);
      if (memberRef.current) {
        fetch("/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, id, on }), keepalive: true }).catch(() => {});
      } else if (on && accounts) {
        maybePrompt();
      }
      return true;
    },
    [accounts, maybePrompt, router],
  );

  const ids = useCallback((kind: SavedKind) => saved[kind], [saved]);
  const has = useCallback((kind: SavedKind, id: string) => saved[kind].includes(id), [saved]);
  return (
    <Context.Provider value={{ ids, has, toggle, total: saved.theatre.length + saved.movie.length, accounts, member, prompt, dismissPrompt }}>
      {children}
    </Context.Provider>
  );
}

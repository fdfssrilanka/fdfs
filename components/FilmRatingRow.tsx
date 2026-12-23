"use client";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/track";

const KEY = "fdfs-ratings";
const read = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch {
    return {};
  }
};

/**
 * The line under the film title: age rating badge, how long, and the Info and Rate links.
 * Clicking Rate opens the five stars in a row of their own underneath. The choice is kept on this device only,
 * because there is no audience score on the site.
 */
export default function FilmRatingRow({ id, title, certificate, runtime }: { id: string; title: string; certificate?: string; runtime?: string }) {
  const [mine, setMine] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMine(read()[id] ?? 0));
  }, [id]);

  const save = (n: number) => {
    const all = read();
    if (n) all[id] = n;
    else delete all[id];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
    setMine(n);
    setOpen(false);
    if (n) trackEvent("rate_movie", { movie_id: id, content_name: title.slice(0, 100), rating: String(n) });
  };

  return (
    <div className="mt-2" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      {/* Age rating, how long, and the Info and Rate links, in one row as on Fandango. */}
      <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3">
        {certificate && <span title="Age rating" className="rounded border-2 border-ink/80 px-1.5 py-0.5 text-xs font-extrabold leading-tight sm:px-2 sm:text-sm">{certificate}</span>}
        {runtime && <span className="text-sm text-ink sm:text-base">{runtime}</span>}
        <span className="ml-auto flex items-center gap-1.5 text-sm sm:ml-3 sm:gap-2 sm:text-base">
          <a href="#info" className="inline-flex min-h-9 items-center font-bold text-link hover:underline">Info</a>
          <span aria-hidden className="text-muted">•</span>
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex min-h-9 items-center gap-1 font-bold text-link hover:underline">
            {mine ? <><Star className="size-4 fill-accent text-accent" aria-hidden /> {mine}/5</> : "Rate"}
            <span className="sr-only"> {title}</span>
          </button>
        </span>
      </div>
      {open && (
        <div role="group" aria-label={`Rate ${title}`} className="flex items-center justify-end sm:justify-start">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => save(n)} className="grid size-9 place-items-center rounded-md hover:bg-white/10">
              <Star className={`size-6 ${n <= mine ? "fill-accent text-accent" : "text-ink/60"}`} aria-hidden />
            </button>
          ))}
          {mine > 0 && <button type="button" onClick={() => save(0)} className="ml-2 text-xs font-bold text-link hover:underline">Clear</button>}
          <span className="ml-3 hidden text-xs text-muted sm:inline">Saved on this device only</span>
        </div>
      )}
    </div>
  );
}

"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Movie, Showtime } from "@/lib/types";
import { formatRuntime } from "@/lib/format";
import { t } from "@/lib/i18n";
import DateStrip from "./DateStrip";
import FormatGroup, { byRank } from "./FormatGroup";
import Poster from "./Poster";
import { useDates, useNow } from "./useNow";

export default function TheatreMovies({ movies, showtimes }: { movies: Movie[]; showtimes: Showtime[] }) {
  const now = useNow();
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedFormat, setPickedFormat] = useState<string | null>(null);
  const all = useMemo(() => [...new Set(showtimes.map((s) => s.date))].sort(), [showtimes]);
  const dates = useDates(all, now);
  const date = picked && dates.includes(picked) ? picked : (dates[0] ?? "");

  // Exact duplicates (same film, time and format that day) are one session as far as a visitor can tell, so count and show them once.
  const onDate = useMemo(() => {
    const seen = new Set<string>();
    return showtimes.filter((s) => {
      const k = `${s.movieId}|${s.time}|${s.format}`;
      if (s.date !== date || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [showtimes, date]);
  const formats = useMemo(() => [...new Set(onDate.map((s) => s.format))].sort(byRank), [onDate]);
  const format = pickedFormat && formats.includes(pickedFormat) ? pickedFormat : null;

  const rows = useMemo(
    () =>
      movies
        .map((movie) => {
          const byFormat = new Map<string, Showtime[]>();
          for (const s of onDate) if (s.movieId === movie.id && (!format || s.format === format)) byFormat.set(s.format, [...(byFormat.get(s.format) ?? []), s]);
          return { movie, groups: [...byFormat].sort(([a], [b]) => byRank(a, b)) };
        })
        .filter((r) => r.groups.length),
    [movies, onDate, format],
  );

  return (
    <div id="showtimes">
      <DateStrip dates={dates} selected={date} onSelect={setPicked} today={now?.date ?? null} />
      {formats.length > 1 && (
        <div role="group" aria-label="Filter by format" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {["All", ...formats].map((f) => {
            const active = f === "All" ? !format : f === format;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => setPickedFormat(f === "All" ? null : f)}
                className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-bold ${active ? "bg-link2 text-white" : "border border-line text-link hover:border-link2"}`}
              >
                {f === "All" ? t("movie.allFormats") : f}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-4 space-y-4">
        {rows.map(({ movie, groups }) => (
          <article key={movie.id} className="rounded-2xl border border-line bg-surface p-4 sm:p-5 md:grid md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-8">
            <div className="flex gap-4">
              <Link href={`/movies/${movie.slug}`} className="w-24 shrink-0 self-start overflow-hidden rounded-lg sm:w-28">
                <Poster src={movie.posterUrl} title={movie.title} sizes="112px" />
              </Link>
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold leading-tight">
                  <Link href={`/movies/${movie.slug}`} className="hover:text-accent">{movie.title}</Link>
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                  {movie.certificate && <span className="rounded border border-ink/60 px-1.5 py-0.5 text-[11px] font-bold leading-none text-ink">{movie.certificate}</span>}
                  {movie.runtimeMin ? <span>{formatRuntime(movie.runtimeMin)}</span> : null}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{[movie.language, movie.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <div className="mt-5 divide-y divide-line md:mt-0">
              {groups.map(([f, list]) => <FormatGroup key={f} format={f} list={list} now={now} />)}
            </div>
          </article>
        ))}
        {rows.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{t("movie.noShowtimes")}</p>}
      </div>
    </div>
  );
}

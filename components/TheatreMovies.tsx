"use client";
import Link from "next/link";
import { Armchair } from "lucide-react";
import { useMemo, useState } from "react";
import type { Movie, Showtime } from "@/lib/types";
import { formatLkr, formatRuntime, isPast } from "@/lib/format";
import { t } from "@/lib/i18n";
import { host } from "@/lib/site";
import DateStrip from "./DateStrip";
import ExperienceBadge, { hasBadge } from "./ExperienceBadge";
import Poster from "./Poster";
import TimePills from "./TimePills";
import TrackedLink from "./TrackedLink";
import { useDates, useNow } from "./useNow";

/** Showtimes are grouped the way a cinema sells them: premium screens first, then 3D, then standard 2D. */
type Tier = "premium" | "3d" | "standard";
const tierOf = (f: string): Tier => (f === "3D" ? "3d" : f === "2D" ? "standard" : "premium");
const TIERS: Record<Tier, { order: number; label: string; text: string; bar: string }> = {
  premium: { order: 0, label: "Premium format", text: "text-accent", bar: "border-accent" },
  "3d": { order: 1, label: "3D", text: "text-link", bar: "border-link" },
  standard: { order: 2, label: "Standard", text: "text-ink", bar: "border-soft" },
};
const PREMIUM = ["IMAX", "Dolby Atmos", "Gold Class", "Platinum", "Luxe", "Gold", "Silver"];
const rank = (f: string) => TIERS[tierOf(f)].order * 100 + (PREMIUM.includes(f) ? PREMIUM.indexOf(f) : 50);
const byRank = (a: string, b: string) => rank(a) - rank(b) || a.localeCompare(b);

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
              {groups.map(([f, list]) => {
                const tier = TIERS[tierOf(f)];
                const prices = list.map((s) => s.price).filter((p): p is number => typeof p === "number");
                const next = [...list].sort((a, b) => a.time.localeCompare(b.time)).find((s) => !now || !isPast(s.date, s.time, now));
                const info = [`${list.length} ${list.length === 1 ? "show" : "shows"}`, prices.length ? `from ${formatLkr(Math.min(...prices))}` : ""].filter(Boolean).join(" · ");
                return (
                  <section key={f} aria-label={`${f} showtimes`} className="py-5 first:pt-0 last:pb-0">
                    <p className={`text-sm font-extrabold ${tier.text}`}>{tier.label}</p>
                    <div className={`mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border-l-4 bg-surface-2 px-3 py-2.5 ${tier.bar}`}>
                      {hasBadge(f) ? <ExperienceBadge name={f} size="sm" /> : <span className="text-sm font-extrabold">{f}</span>}
                      <span className="text-xs text-muted">{info}</span>
                    </div>
                    <div className="mt-3">
                      <TimePills showtimes={list} now={now} />
                    </div>
                    {next && (
                      <TrackedLink
                        href={next.bookingUrl}
                        track={{ kind: "book_button", movieId: next.movieId, theatreId: next.theatreId, format: next.format, date: next.date, time: next.time }}
                        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-link2 px-5 text-sm font-bold text-white no-underline hover:bg-link2/90"
                      >
                        <Armchair className="size-4" aria-hidden /> {t("movie.bookOn", { site: host(next.bookingUrl) })}
                      </TrackedLink>
                    )}
                  </section>
                );
              })}
            </div>
          </article>
        ))}
        {rows.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{t("movie.noShowtimes")}</p>}
      </div>
    </div>
  );
}

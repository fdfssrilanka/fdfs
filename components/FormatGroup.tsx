"use client";
import { Armchair } from "lucide-react";
import { formatLkr, isPast } from "@/lib/format";
import { t } from "@/lib/i18n";
import { host } from "@/lib/site";
import type { Showtime } from "@/lib/types";
import ExperienceBadge, { hasBadge } from "./ExperienceBadge";
import TimePills from "./TimePills";
import TrackedLink from "./TrackedLink";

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
/** Sort formats premium first, then 3D, then standard. */
export const byRank = (a: string, b: string) => rank(a) - rank(b) || a.localeCompare(b);

/** One format's sessions at one theatre: tier label, format badge with count and price, the time pills and a Book button. Same block on theatre and movie pages. */
export default function FormatGroup({ format, list, now }: { format: string; list: Showtime[]; now: { date: string; time: string } | null }) {
  const tier = TIERS[tierOf(format)];
  // The cinemas' data sometimes lists one session twice; count it once.
  const seen = new Set<string>();
  const unique = list.filter((s) => {
    const k = `${s.movieId}|${s.theatreId}|${s.date}|${s.time}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const prices = unique.map((s) => s.price).filter((p): p is number => typeof p === "number");
  const next = [...unique].sort((a, b) => a.time.localeCompare(b.time)).find((s) => !now || !isPast(s.date, s.time, now));
  const info = [`${unique.length} ${unique.length === 1 ? "show" : "shows"}`, prices.length ? `from ${formatLkr(Math.min(...prices))}` : ""].filter(Boolean).join(" · ");
  return (
    <section aria-label={`${format} showtimes`} className="py-5 first:pt-0 last:pb-0">
      <p className={`text-sm font-extrabold ${tier.text}`}>{tier.label}</p>
      <div className={`mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border-l-4 bg-surface-2 px-3 py-2.5 ${tier.bar}`}>
        {hasBadge(format) ? <ExperienceBadge name={format} size="sm" /> : <span className="text-sm font-extrabold">{format}</span>}
        <span className="text-xs text-muted">{info}</span>
      </div>
      <div className="mt-3">
        <TimePills showtimes={unique} now={now} />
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
}

import type { Metadata } from "next";
import Link from "next/link";
import FaqList from "@/components/Faq";
import PageIntro from "@/components/PageIntro";
import { getCinema, getTheatres } from "@/lib/data";
import { regionOf } from "@/lib/geo";
import { formatLkr, shortDate } from "@/lib/format";
import { joinList, theatreNames } from "@/lib/seo";

function rows() {
  return getTheatres()
    .filter((t) => t.priceFrom)
    .map((t) => ({ t, city: regionOf(t.city), ...theatreNames(t) }))
    .sort((a, b) => a.city.localeCompare(b.city) || a.t.name.localeCompare(b.t.name));
}

export function generateMetadata(): Metadata {
  const r = rows();
  const cheapest = r.length ? Math.min(...r.map((x) => x.t.priceFrom!)) : 0;
  return {
    title: "Cinema Ticket Prices in Sri Lanka – Savoy, Regal, Scope, PVR, Lite & More | fdfs.lk",
    description: r.length
      ? `Movie ticket prices at ${r.length} cinemas in Sri Lanka, from ${formatLkr(cheapest)}: Scope, PVR, Regal, Lite, Cine City, Skylight and more, compared by cinema and town.`
      : "Cinema ticket prices in Sri Lanka by cinema and town.",
    alternates: { canonical: "/ticket-prices" },
    // Prices come from a snapshot that has to be re-read regularly; a page with almost nothing on it should not be indexed.
    robots: r.length >= 5 ? undefined : { index: false, follow: true },
  };
}

export default function TicketPricesPage() {
  const r = rows();
  const asOf = r.map((x) => x.t.priceAsOf!).sort().at(-1);
  const cheapest = r.length ? [...r].sort((a, b) => a.t.priceFrom! - b.t.priceFrom!)[0] : undefined;
  const priciest = r.length ? [...r].sort((a, b) => b.t.priceTo! - a.t.priceTo!)[0] : undefined;
  const faq = r.length
    ? [
        { q: "How much is a cinema ticket in Sri Lanka?", a: `Lowest listed ticket prices run from ${formatLkr(cheapest!.t.priceFrom!)} at ${cheapest!.short} to ${formatLkr(priciest!.t.priceTo!)} for premium screens such as ${priciest!.short}, as listed on BookMyShow on ${shortDate(asOf!)}. Most town cinemas charge ${formatLkr(200)} to ${formatLkr(800)}; city multiplexes charge more.` },
        { q: "Which cinemas are cheapest?", a: `The lowest listed prices are at ${joinList([...r].sort((a, b) => a.t.priceFrom! - b.t.priceFrom!).slice(0, 4).map((x) => `${x.short} (from ${formatLkr(x.t.priceFrom!)})`))}.` },
        { q: "Do ticket prices change?", a: "Yes. Prices depend on the screen, seat class, day and time, and cinemas change them without notice. Always confirm the price on the booking page before paying." },
      ]
    : [];
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageIntro h1="Cinema ticket prices in Sri Lanka">
        {r.length
          ? `Lowest listed movie ticket prices at ${r.length} cinemas, compared by town. Prices were read from BookMyShow on ${shortDate(asOf!)}; they vary by screen, seat, day and time, so confirm on the booking page.`
          : "Ticket prices are being updated. Check each cinema's page for its booking link."}
      </PageIntro>
      <p className="mb-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
        <Link href="/showtimes/today" className="text-link underline underline-offset-2">Show times today</Link>
        <Link href="/movies" className="text-link underline underline-offset-2">Movies now showing</Link>
        <Link href="/offers" className="text-link underline underline-offset-2">Cinema offers</Link>
      </p>
      {r.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Cinema</th><th className="px-4 py-3">Town</th><th className="px-4 py-3">Lowest ticket price</th><th className="px-4 py-3">Chain</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {r.map(({ t, city, short }) => (
                <tr key={t.id}>
                  <th scope="row" className="px-4 py-3 font-bold"><Link href={`/theatres/${t.slug}`} className="hover:text-accent">{short === t.name ? t.name : `${short}`}</Link></th>
                  <td className="px-4 py-3 text-ink/80">{city}</td>
                  <td className="px-4 py-3">{t.priceTo! > t.priceFrom! ? `${formatLkr(t.priceFrom!)} – ${formatLkr(t.priceTo!)}` : formatLkr(t.priceFrom!)}</td>
                  <td className="px-4 py-3 text-ink/80">{getCinema(t.cinemaId)?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted">
        Each figure is the lowest ticket price among the sessions listed for that cinema; the higher figure is the lowest price at its most expensive sessions, such as premium screens. These are not the cinemas&apos; official price lists. fdfs.lk doesn&apos;t sell tickets.
      </p>
      {faq.length > 0 && <div className="mt-10 max-w-3xl"><FaqList faq={faq} /></div>}
    </div>
  );
}

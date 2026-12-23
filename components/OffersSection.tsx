import { getCinema } from "@/lib/data";
import type { Offer } from "@/lib/types";
import Link from "next/link";
import Carousel from "./Carousel";
import OfferCard from "./OfferCard";

/** Special offers as a scrolling row of cards (arrow on the right when there are more than fit). */
export default function OffersSection({ offers, title = "Special offers", limit = 8, bare = true, className = "", compact = false }: { offers: Offer[]; title?: string; limit?: number; bare?: boolean; className?: string; compact?: boolean }) {
  if (!offers.length) return null;
  // Compact: up to two small cards in a row (the movie page), the way Fandango shows one offer under the film header.
  if (compact) {
    return (
      <section aria-label={title} className={className}>
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
          {offers.slice(0, 2).map((o) => (
            <OfferCard key={o.id} offer={o} cinemaName={getCinema(o.cinemaId)?.name} compact />
          ))}
        </div>
        {offers.length > 2 && <Link href="/offers" className="mt-2 inline-flex min-h-9 items-center text-xs font-bold uppercase tracking-wide text-link hover:underline">See all {offers.length} offers</Link>}
      </section>
    );
  }
  const row = (
    <Carousel title={title} href="/offers" linkLabel="See all offers" slideClass="basis-[90%] sm:basis-[62%] lg:basis-[44%]" arrowTop="top-[38%]" bare={bare}>
      {offers.slice(0, limit).map((o) => (
        <OfferCard key={o.id} offer={o} cinemaName={getCinema(o.cinemaId)?.name} />
      ))}
    </Carousel>
  );
  return className ? <div className={className}>{row}</div> : row;
}

import { MapPin, Phone } from "lucide-react";
import { BadgeRow } from "./ExperienceBadge";
import HeartButton from "./HeartButton";
import OfferTag from "./OfferTag";
import SpecBadge from "./SpecBadge";
import type { Theatre } from "@/lib/types";

/** Top of a theatre page: chain, name, address, quick links, formats (Gold Class, Dolby Atmos, 4K...), spec chips and how tickets are sold. */
export default function TheatreBanner({ th, cinemaName, place, hasOffers, ticketing, exps }: { th: Theatre; cinemaName: string; place: string; hasOffers: boolean; ticketing: string; exps: string[] }) {
  const specs = th.specs ?? [];
  return (
    <header className="rounded-2xl border border-line bg-linear-to-br from-surface via-surface to-[#2b2400] p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded bg-accent px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-accent-ink">{cinemaName}</span>
        {hasOffers && <OfferTag />}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <h1 className="font-display text-4xl uppercase leading-none sm:text-5xl">{th.name}</h1>
        <HeartButton id={th.id} name={th.name} className="-mt-1 shrink-0" />
      </div>
      <address className="mt-3 flex items-start gap-2 not-italic text-ink/85">
        <MapPin aria-hidden className="mt-1 size-4 shrink-0" /> {place}
      </address>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm font-bold uppercase tracking-wide">
        <li><a href="#info" className="inline-flex min-h-11 items-center text-link hover:underline">Theatre info</a></li>
        <li><a href={th.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-link hover:underline">View map</a></li>
        {th.phone && (
          <li><a href={`tel:${th.phone}`} className="inline-flex min-h-11 items-center gap-1.5 normal-case tracking-normal hover:text-accent"><Phone className="size-4" aria-hidden /> {th.phone}</a></li>
        )}
      </ul>
      {exps.length > 0 && (
        <div className="mt-3">
          <BadgeRow names={exps} />
        </div>
      )}
      {specs.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {specs.map((x) => <SpecBadge key={x} spec={x} size="sm" />)}
        </div>
      )}
      <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4 text-sm text-ink/80">
        <span>{ticketing}</span>
        <a href="#info" className="font-bold text-link hover:underline">See details</a>
      </p>
    </header>
  );
}

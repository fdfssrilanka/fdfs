import { MapPin } from "lucide-react";
import Link from "next/link";
import { regionSlug } from "@/lib/data";
import { BadgeRow } from "./ExperienceBadge";

/** Top of a cinema chain page, in the same style as a theatre page's banner: chain, name, where it is, quick links, formats. */
export default function ChainBanner({ h1, intro, aka, count, regions, formats, hasMovies }: { h1: string; intro: string; aka: string[]; count: number; regions: string[]; formats: string[]; hasMovies: boolean }) {
  return (
    <header className="rounded-2xl border border-line bg-linear-to-br from-surface via-surface to-[#2b2400] p-5 sm:p-7">
      <span className="rounded bg-accent px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-accent-ink">Cinema chain</span>
      <h1 className="mt-3 font-display text-4xl uppercase leading-none sm:text-5xl">{h1}</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink/85">{intro}</p>
      <p className="mt-3 flex items-start gap-2 text-ink/85">
        <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
        <span>
          {count} location{count === 1 ? "" : "s"} in{" "}
          {regions.map((r, i) => (
            <span key={r}>{i > 0 && ", "}<Link href={`/film-halls/${regionSlug(r)}`} className="text-link hover:underline">{r}</Link></span>
          ))}
        </span>
      </p>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm font-bold uppercase tracking-wide">
        <li><a href="#locations" className="inline-flex min-h-11 items-center text-link hover:underline">Locations</a></li>
        {hasMovies && <li><a href="#movies" className="inline-flex min-h-11 items-center text-link hover:underline">Movies showing</a></li>}
      </ul>
      {formats.length > 0 && (
        <div className="mt-3">
          <BadgeRow names={formats} />
        </div>
      )}
      {aka.length > 0 && <p className="mt-5 border-t border-line pt-4 text-sm text-ink/80">Also searched as: {aka.join(" · ")}</p>}
    </header>
  );
}

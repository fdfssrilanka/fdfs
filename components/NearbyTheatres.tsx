import Link from "next/link";
import { regionLabel, regionSlug } from "@/lib/data";
import type { Theatre } from "@/lib/types";

const placeOf = (t: Theatre) => (t.address ? (t.address.toLowerCase().includes(t.city.toLowerCase()) ? t.address : `${t.address}, ${t.city}`) : t.city);

/** Other theatres close to this one (nearest first), each linking to its own page, plus a link to the whole region. */
export default function NearbyTheatres({ theatres, close, region }: { theatres: Theatre[]; close: boolean; region: string }) {
  if (!theatres.length) return null;
  return (
    <section aria-labelledby="nearby" className="mt-10">
      <h2 id="nearby" className="mb-3 text-xl font-extrabold">{close ? "Nearby theatres" : "Closest theatres"}</h2>
      <ul className="grid gap-x-6 gap-y-5 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 xl:grid-cols-3">
        {theatres.map((t) => (
          <li key={t.id} className="min-w-0">
            <Link href={`/theatres/${t.slug}`} className="text-sm font-extrabold uppercase leading-snug text-link hover:underline">{t.name}</Link>
            <p className="mt-1 text-sm text-ink/75">{placeOf(t)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-right">
        <Link href={`/film-halls/${regionSlug(region)}`} className="inline-flex min-h-11 items-center text-sm font-extrabold uppercase tracking-wide text-link hover:underline">
          See more theatres near {regionLabel(region)}
        </Link>
      </p>
    </section>
  );
}

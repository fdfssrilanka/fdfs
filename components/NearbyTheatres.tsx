import Link from "next/link";
import { regionLabel, regionSlug } from "@/lib/data";
import type { Theatre } from "@/lib/types";

/** Street on the first line, town on the second ("137, Sir James Pieris Mawatha" / "Colombo 2"), like a postal address. */
function addressLines(t: Theatre): string[] {
  const a = t.address.replace(/\s+/g, " ").trim().replace(/[.,\s]+$/, "");
  if (!a) return [t.city];
  const i = a.lastIndexOf(",");
  if (i === -1) return a.toLowerCase().includes(t.city.toLowerCase()) ? [a] : [a, t.city];
  return [a.slice(0, i).replace(/[,\s]+$/, ""), a.slice(i + 1).trim()];
}

/** Other theatres close to this one (nearest first), each linking to its own page, plus a link to the whole region. */
export default function NearbyTheatres({ theatres, close, region }: { theatres: Theatre[]; close: boolean; region: string }) {
  if (!theatres.length) return null;
  return (
    <section aria-labelledby="nearby" className="mt-10">
      <h2 id="nearby" className="mb-3 text-xl font-extrabold uppercase">{close ? "Nearby theatres" : "Closest theatres"}</h2>
      <ul className="grid gap-x-7 gap-y-5 rounded-lg border border-line px-5 py-5 sm:grid-cols-2 xl:grid-cols-3">
        {theatres.map((t) => (
          <li key={t.id} className="min-w-0 text-sm leading-snug">
            <Link href={`/theatres/${t.slug}`} className="font-bold uppercase text-link hover:underline">{t.name}</Link>
            {addressLines(t).map((line) => (
              <p key={line} className="mt-0.5 text-ink">{line}</p>
            ))}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-right">
        <Link href={`/film-halls/${regionSlug(region)}`} className="inline-flex min-h-11 items-center text-sm font-bold uppercase text-link hover:underline">
          See more theatres near {regionLabel(region)}
        </Link>
      </p>
    </section>
  );
}

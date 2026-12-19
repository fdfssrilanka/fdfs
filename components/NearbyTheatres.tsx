import Link from "next/link";
import { regionLabel, regionSlug } from "@/lib/data";
import type { Theatre } from "@/lib/types";
import TheatreList from "./TheatreList";

/** Other theatres close to this one (nearest first), each linking to its own page, plus a link to the whole region. */
export default function NearbyTheatres({ theatres, close, region }: { theatres: Theatre[]; close: boolean; region: string }) {
  if (!theatres.length) return null;
  return (
    <section aria-labelledby="nearby" className="mt-10">
      <h2 id="nearby" className="mb-3 text-xl font-extrabold uppercase">{close ? "Nearby theatres" : "Closest theatres"}</h2>
      <TheatreList theatres={theatres} />
      <p className="mt-3 text-right">
        <Link href={`/film-halls/${regionSlug(region)}`} className="inline-flex min-h-11 items-center text-sm font-bold uppercase text-link hover:underline">
          See more theatres near {regionLabel(region)}
        </Link>
      </p>
    </section>
  );
}

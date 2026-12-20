import Link from "next/link";
import { hasShowtimes } from "@/lib/data";
import type { Theatre } from "@/lib/types";
import { BadgeRow } from "./ExperienceBadge";

/** Street on the first line, town on the second ("137, Sir James Pieris Mawatha" / "Colombo 2"), like a postal address. */
export function addressLines(t: Theatre): string[] {
  const a = t.address.replace(/\s+/g, " ").trim().replace(/[.,\s]+$/, "");
  if (!a) return [t.city];
  const i = a.lastIndexOf(",");
  if (i === -1) return a.toLowerCase().includes(t.city.toLowerCase()) ? [a] : [a, t.city];
  const street = a.slice(0, i).replace(/[,\s]+$/, "");
  const town = a.slice(i + 1).trim();
  // "Badulla, Badulla" reads once.
  return street.toLowerCase() === town.toLowerCase() ? [street] : [street, town];
}

/** The grid inside a theatre box; every list of theatres on the site uses it. */
export const THEATRE_LIST_CLASS = "grid gap-x-7 gap-y-5 rounded-lg border border-line px-5 py-5 sm:grid-cols-2 xl:grid-cols-3";

/**
 * One theatre in the box, in the style of Fandango's theatre lists: blue name, two-line address.
 * `detailed` adds what the old cards carried (formats, "Showtimes online"); `away` adds a straight-line distance in km.
 */
export function TheatreItem({ theatre: t, detailed = false, away }: { theatre: Theatre; detailed?: boolean; away?: number }) {
  const specs = t.specs ?? [];
  const exps = t.experiences.filter((e) => !(specs.includes("AC") && e === "Air Conditioned") && !(specs.includes("3D") && e === "3D"));
  return (
    <li className="min-w-0 text-sm leading-snug">
      <Link href={`/theatres/${t.slug}`} className="font-bold uppercase text-link hover:underline">{t.name}</Link>
      {addressLines(t).map((line, i) => (
        <p key={i} className="mt-0.5 text-ink">{line}</p>
      ))}
      {away != null && <p className="mt-0.5 text-xs text-muted">{away < 2 ? "Nearby" : `About ${away} km away`}</p>}
      {detailed && hasShowtimes(t.id) && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-green"><span className="size-2 rounded-full bg-green" aria-hidden /> Showtimes online</p>
      )}
      {detailed && exps.length > 0 && (
        <div className="mt-2">
          <BadgeRow names={exps} size="sm" max={4} />
        </div>
      )}
    </li>
  );
}

/** A bordered box of theatres. `km` adds a distance per theatre id. */
export default function TheatreList({ theatres, detailed = false, km }: { theatres: Theatre[]; detailed?: boolean; km?: Map<string, number> }) {
  if (!theatres.length) return null;
  return (
    <ul className={THEATRE_LIST_CLASS}>
      {theatres.map((t) => <TheatreItem key={t.id} theatre={t} detailed={detailed} away={km?.get(t.id)} />)}
    </ul>
  );
}

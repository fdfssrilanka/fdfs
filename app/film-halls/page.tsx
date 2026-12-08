import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/PageIntro";
import { getAreas, getCities, getTheatresByCity } from "@/lib/data";
import { regionOf } from "@/lib/geo";
import { getNearTowns } from "@/lib/nearby";

export const metadata: Metadata = {
  title: "Film Halls in Sri Lanka – Cinemas by City & Town, Time Table Today | fdfs.lk",
  description: "Film halls and cinemas across Sri Lanka by city and town, from Colombo, Kandy and Jaffna to Kiribathgoda, Dehiwala and Chilaw, with show times, addresses and phone numbers.",
  alternates: { canonical: "/film-halls" },
};

export default function FilmHallsIndex() {
  const areas = getAreas();
  const regions = getCities().map((c) => ({ ...c, halls: getTheatresByCity(c.name).length, towns: areas.filter((a) => regionOf(a.theatres[0].city) === c.name) }));
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageIntro h1="Film halls in Sri Lanka">
        {`Film halls and cinemas in ${regions.length} cities and districts and ${areas.length} towns across Sri Lanka. Choose a place for its cinemas, today's time table, addresses and phone numbers. Or see `}
        <Link href="/showtimes/today" className="text-link underline underline-offset-2">show times today</Link>{" or "}
        <Link href="/theatres" className="text-link underline underline-offset-2">cinemas near me</Link>.
      </PageIntro>
      <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {regions.map((c) => (
          <section key={c.slug}>
            <h2 className="mb-2 text-lg font-extrabold">
              <Link href={`/film-halls/${c.slug}`} className="hover:text-accent">Film halls in {c.label}</Link> <span className="text-sm font-normal text-muted">({c.halls})</span>
            </h2>
            {c.towns.length > 0 && (
              <ul>
                {c.towns.map((a) => (
                  <li key={a.slug}>
                    <Link href={`/film-halls/${a.slug}`} className="inline-flex min-h-9 items-center text-sm text-link hover:underline">
                      Film halls in {a.name} <span className="ml-2 text-muted">({a.theatres.length})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <section className="mt-10">
        <h2 className="mb-2 text-lg font-extrabold">Nearest film halls to towns without a cinema</h2>
        <p className="text-sm leading-loose">
          {getNearTowns().map((n, i) => (
            <span key={n.slug}>{i > 0 && " · "}<Link href={`/film-halls/${n.slug}`} className="text-link underline underline-offset-2">Film halls near {n.name}</Link></span>
          ))}
        </p>
      </section>
    </div>
  );
}

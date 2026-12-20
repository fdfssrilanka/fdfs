"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Showtime } from "@/lib/types";
import CityPill from "./CityPill";
import LocateLink from "./LocateLink";
import ExperienceBadge, { hasBadge } from "./ExperienceBadge";
import PillSelect from "./PillSelect";
import Poster from "./Poster";
import TimePills from "./TimePills";
import { useNow } from "./useNow";
import { useCityPick } from "./useCityPick";

export interface DayFilm {
  id: string;
  slug: string;
  title: string;
  posterUrl: string;
  language: string;
  certificate: string;
  /** One entry per format the film plays in at this theatre. */
  formats: { format: string; showtimes: Showtime[] }[];
}
export interface DayTheatre {
  id: string;
  slug: string;
  name: string;
  address: string;
  chain: string;
  films: DayFilm[];
}
export interface DayCity {
  region: string;
  label: string;
  theatres: DayTheatre[];
}

/**
 * Every show time on one day as cards: a theatre card per cinema, a poster row per film, the site's time pills grouped by format.
 * Filters by city and by film language; everything renders for "all" first so the page's HTML is complete.
 */
export default function DayShowtimes({ cities, word }: { cities: DayCity[]; word: string }) {
  const now = useNow();
  const [lang, setLang] = useState("");
  const names = useMemo(() => cities.map((c) => c.region).sort(), [cities]);
  const { city, choose, useMyLocation, locating, locateError, reset } = useCityPick(names, "showtimes_page");
  const languages = useMemo(() => [...new Set(cities.flatMap((c) => c.theatres.flatMap((t) => t.films.map((f) => f.language))).filter(Boolean))].sort(), [cities]);

  const shown = useMemo(
    () =>
      cities
        .filter((c) => !city || c.region === city)
        .map((c) => ({ ...c, theatres: c.theatres.map((t) => ({ ...t, films: t.films.filter((f) => !lang || f.language === lang) })).filter((t) => t.films.length) }))
        .filter((c) => c.theatres.length),
    [cities, city, lang],
  );
  const theatreCount = shown.reduce((n, c) => n + c.theatres.length, 0);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start gap-x-4 gap-y-3">
        {cities.length > 1 && (
          <div className="flex flex-col items-start gap-1">
            <CityPill value={city} onChange={choose} options={names.map((r) => ({ value: r, label: cities.find((c) => c.region === r)?.label ?? r }))} onLocate={useMyLocation} locating={locating} showLocate={false} />
            <LocateLink onClick={useMyLocation} locating={locating} />
          </div>
        )}
        {languages.length > 1 && <PillSelect value={lang} onChange={setLang} options={languages.map((l) => ({ value: l, label: l }))} allLabel="Language: All" label="Language" />}
        {(city || lang) && (
          <button type="button" onClick={() => { reset(); setLang(""); }} className="min-h-11 px-2 text-sm font-semibold text-link hover:underline">Clear filters</button>
        )}
      </div>
      {locateError && <p role="alert" className="-mt-2 mb-4 text-xs text-red-300">{locateError}</p>}
      <p className="mb-6 text-sm text-muted">{theatreCount} cinema{theatreCount === 1 ? "" : "s"} with show times {word}</p>

      {shown.map((c) => (
        <section key={c.region} className="mb-10" aria-labelledby={`city-${c.region}`}>
          <h2 id={`city-${c.region}`} className="mb-4 text-xl font-extrabold">Cinemas in {c.label}: show times {word}</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {c.theatres.map((t) => (
              <article key={t.id} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
                <h3 className="text-base font-extrabold"><Link href={`/theatres/${t.slug}`} className="hover:text-accent">{t.name}</Link></h3>
                {t.address && <p className="mt-0.5 text-sm text-muted">{t.address}</p>}
                <ul className="mt-4 divide-y divide-line">
                  {t.films.map((f) => (
                    <li key={f.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                      <Link href={`/movies/${f.slug}`} className="w-16 shrink-0 self-start overflow-hidden rounded-md border border-line hover:border-accent">
                        <Poster src={f.posterUrl} title={f.title} sizes="64px" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link href={`/movies/${f.slug}`} className="font-bold leading-snug hover:text-accent">{f.title}</Link>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                          {f.certificate && <span className="rounded border border-ink/60 px-1.5 py-0.5 text-[11px] font-bold leading-none text-ink">{f.certificate}</span>}
                          {f.language && <span>{f.language}</span>}
                        </p>
                        <div className="mt-3 space-y-3">
                          {f.formats.map(({ format, showtimes }) => (
                            <div key={format}>
                              {format !== "2D" && (hasBadge(format) ? <div className="mb-2"><ExperienceBadge name={format} size="sm" /></div> : <p className="mb-2 text-xs font-extrabold">{format}</p>)}
                              <TimePills showtimes={showtimes} now={now} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Booking on {t.chain || "the cinema's site"}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
      {shown.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">No show times match these filters.</p>}
    </>
  );
}

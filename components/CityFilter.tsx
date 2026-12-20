"use client";
import { LocateFixed } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { distanceToCity } from "@/lib/geo";
import { trackEvent } from "@/lib/track";
import CityPill from "./CityPill";
import { useCity } from "./CityProvider";
import { THEATRE_LIST_CLASS } from "./TheatreList";

const NEAR = "@near";

export interface FilterItem {
  id: string;
  /** Cities this item belongs to (a cinema has one, a movie can play in several). */
  regions: string[];
  node: React.ReactNode;
}

/**
 * Cinemas and movies on a premium-format page (3D, Gold Class, IMAX...) with a city picker above them.
 * Everything is rendered for "All cities" first, so the page's HTML is complete; picking a city narrows both lists.
 */
export default function CityFilter({ cinemaHeading, movieHeading, cinemas, movies, labels = {} }: { cinemaHeading: string; movieHeading: string; cinemas: FilterItem[]; movies: FilterItem[]; labels?: Record<string, string> }) {
  const label = (r: string) => labels[r] ?? r;
  // "" is all cities, NEAR means the city closest to the visitor that has a cinema on this page, anything else is a chosen city.
  const [pick, setPick] = useState("");
  const { coords, locate, locating, locateError } = useCity();

  const cities = useMemo(() => {
    const count = new Map<string, number>();
    for (const c of cinemas) for (const r of c.regions) count.set(r, (count.get(r) ?? 0) + 1);
    return [...count].sort(([a], [b]) => a.localeCompare(b));
  }, [cinemas]);

  const nearest = useMemo(() => {
    let best: { name: string; km: number } | null = null;
    if (coords) {
      for (const [name] of cities) {
        const km = distanceToCity(coords, name);
        if (km !== null && (!best || km < best.km)) best = { name, km };
      }
    }
    return best?.name ?? "";
  }, [coords, cities]);
  const city = pick === NEAR ? (locateError ? "" : nearest) : pick;

  const choose = (value: string) => {
    setPick(value);
    trackEvent("select_city", { city: value || "All cities", method: "premium_page" });
  };
  const useMyLocation = () => {
    setPick(NEAR);
    locate();
    trackEvent("select_city", { city: "locate", method: "premium_page_locate" });
  };

  const shownCinemas = city ? cinemas.filter((c) => c.regions.includes(city)) : cinemas;
  const shownMovies = city ? movies.filter((m) => m.regions.includes(city)) : movies;

  return (
    <>
      {cities.length > 1 && (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <CityPill
              value={city}
              onChange={choose}
              options={cities.map(([name]) => ({ value: name, label: label(name) }))}
              onLocate={useMyLocation}
              locating={locating}
            />
            <button type="button" onClick={useMyLocation} disabled={locating} className="inline-flex min-h-9 items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-link hover:underline disabled:opacity-60">
              <LocateFixed className="size-4" aria-hidden /> {locating ? "Locating…" : "Use my location"}
            </button>
          </div>
          {locateError && <p role="alert" className="mb-3 text-xs text-red-300">{locateError}</p>}
        </>
      )}
      <h2 className="mb-3 text-xl font-extrabold">
        {cinemaHeading}
        <span className="ml-2 text-sm font-normal text-muted">{city ? `${shownCinemas.length} in ${label(city)}` : `${shownCinemas.length} in total`}</span>
      </h2>
      <ul className={`mb-10 ${THEATRE_LIST_CLASS}`}>{shownCinemas.map((c) => <Fragment key={c.id}>{c.node}</Fragment>)}</ul>
      {shownMovies.length > 0 && (
        <>
          <h2 className="mb-3 text-xl font-extrabold">{movieHeading}</h2>
          <div className="mb-10 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{shownMovies.map((m) => <div key={m.id} className="contents">{m.node}</div>)}</div>
        </>
      )}
    </>
  );
}

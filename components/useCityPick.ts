"use client";
import { useMemo, useState } from "react";
import { distanceToCity } from "@/lib/geo";
import { trackEvent } from "@/lib/track";
import { useCity } from "./CityProvider";

const NEAR = "@near";

/**
 * City choice for a page's own filter: "" is all cities, a name is that city, and "use my location" picks the closest
 * of `regions` to the visitor once the browser answers. Kept apart from the header's city so a page can show every city by default.
 */
export function useCityPick(regions: string[], method: string) {
  const [pick, setPick] = useState("");
  const { coords, locate, locating, locateError } = useCity();

  const nearest = useMemo(() => {
    let best: { name: string; km: number } | null = null;
    if (coords) {
      for (const name of regions) {
        const km = distanceToCity(coords, name);
        if (km !== null && (!best || km < best.km)) best = { name, km };
      }
    }
    return best?.name ?? "";
  }, [coords, regions]);
  const city = pick === NEAR ? (locateError ? "" : nearest) : pick;

  const choose = (value: string) => {
    setPick(value);
    trackEvent("select_city", { city: value || "All cities", method });
  };
  const useMyLocation = () => {
    setPick(NEAR);
    locate();
    trackEvent("select_city", { city: "locate", method: `${method}_locate` });
  };
  return { city, choose, useMyLocation, locating, locateError, reset: () => setPick("") };
}

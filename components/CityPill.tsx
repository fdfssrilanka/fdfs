"use client";
import { LocateFixed, MapPin } from "lucide-react";
import { t } from "@/lib/i18n";
import PillSelect from "./PillSelect";

/** The city picker with a pin and a "use my location" button, as in the header, on "Theatres near you", on film pages and on the 3D/IMAX pages. */
export default function CityPill({ value, onChange, options, allLabel = "All cities", onLocate, locating, showLocate = true, className = "" }: { value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; allLabel?: string; onLocate: () => void; locating: boolean; /** Off where the row already has a "Use my location" link, so there is only ever one. */ showLocate?: boolean; className?: string }) {
  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      <PillSelect value={value} onChange={onChange} options={options} allLabel={allLabel} label={t("city.select")} icon={<MapPin aria-hidden className="size-4 text-link" />} />
      {showLocate && (
        <button type="button" onClick={onLocate} disabled={locating} aria-label="Use my location" title="Use my location" className="flex size-9 shrink-0 items-center justify-center rounded-full text-link hover:bg-surface disabled:opacity-60">
          <LocateFixed className={`size-5 ${locating ? "animate-pulse" : ""}`} aria-hidden />
        </button>
      )}
    </div>
  );
}

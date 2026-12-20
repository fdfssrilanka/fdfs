"use client";
import { LocateFixed } from "lucide-react";

/** "Use my location" link that sits under a city picker. */
export default function LocateLink({ onClick, locating }: { onClick: () => void; locating: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={locating} className="inline-flex min-h-9 items-center gap-1.5 pl-1 text-xs font-bold uppercase tracking-wide text-link hover:underline disabled:opacity-60">
      <LocateFixed className="size-4" aria-hidden /> {locating ? "Locating…" : "Use my location"}
    </button>
  );
}

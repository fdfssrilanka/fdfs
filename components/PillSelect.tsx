"use client";
import { ChevronDown } from "lucide-react";

/** The site's one filter control: a rounded pill around a select, with an optional icon and the same chevron everywhere (Language, Genre, City). */
export default function PillSelect({ value, onChange, options, allLabel, label, icon }: { value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; allLabel: string; label: string; icon?: React.ReactNode }) {
  return (
    <label className={`relative inline-flex h-full min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface pr-8 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${icon ? "pl-3" : "pl-4"}`}>
      {icon}
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="max-w-40 cursor-pointer appearance-none bg-transparent pr-1 text-ink focus:outline-none">
        <option value="" className="bg-surface">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-surface">{o.label}</option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 size-4 text-muted" />
    </label>
  );
}

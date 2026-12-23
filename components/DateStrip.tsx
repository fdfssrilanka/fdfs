"use client";
import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dateParts } from "@/lib/format";
import { trackEvent } from "@/lib/track";

export default function DateStrip({ dates, selected, onSelect, today }: { dates: string[]; selected: string; onSelect: (d: string) => void; today: string | null }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  // An arrow on wide screens when more dates are hidden to the right (touch screens just swipe).
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    const raf = requestAnimationFrame(check);
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [dates.length]);
  return (
    <div className="sticky top-[4.5rem] z-30 -mx-4 border-b border-line bg-bg/95 px-4 backdrop-blur md:top-24">
      {more && (
        <button type="button" aria-label="Show later dates" onClick={() => row.current?.scrollBy({ left: 280, behavior: "smooth" })} className="absolute right-4 top-1/2 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-bg text-ink shadow-lg hover:border-link2 md:flex">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      )}
      <div ref={row} role="tablist" aria-label="Choose date" className="no-scrollbar flex gap-2 overflow-x-auto py-3">
        {dates.map((d, idx) => {
          const p = dateParts(d);
          const active = d === selected;
          return (
            <div key={d} className="flex shrink-0 gap-2">
            <button
              role="tab"
              aria-selected={active}
              onClick={() => { onSelect(d); trackEvent("select_date", { show_date: d, page_path: location.pathname }); }}
              className={`flex min-h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border text-xs font-semibold ${active ? "border-link2 bg-link2 text-white" : "border-line bg-surface text-ink hover:border-link2"}`}
            >
              <span className="uppercase">{d === today ? "Today" : p.day}</span>
              <span className="text-xl font-black leading-tight">{p.num}</span>
              <span className={active ? "" : "text-muted"}>{p.month}</span>
            </button>
            {d === today && idx < dates.length - 1 && <span aria-hidden className="w-px self-stretch bg-line" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

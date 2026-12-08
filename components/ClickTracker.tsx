"use client";
import { useEffect } from "react";
import { trackEvent } from "@/lib/track";

const clean = (s: string | null | undefined, max: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Records where on the page people click (header, a poster, a filter, the footer...) as a Google Analytics event.
 * One listener for the whole site, so no component needs its own handler. Booking links already report themselves
 * through TrackedLink, so those are skipped here. Only the button or link text is sent, never what is typed in a field.
 */
export default function ClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("a, button, summary, [role=button], [role=tab]");
      if (!el || el.closest("[data-tracked]")) return;
      const area = el.closest("[data-area]")?.getAttribute("data-area") ?? el.closest("header, nav, main, footer, aside, dialog")?.tagName.toLowerCase() ?? "page";
      const section = el.closest("section[id], [id][aria-labelledby], [aria-label]");
      let target = "";
      if (el instanceof HTMLAnchorElement && el.href) {
        try {
          const u = new URL(el.href);
          target = u.origin === location.origin ? u.pathname : u.hostname;
        } catch {}
      }
      trackEvent("ui_click", {
        click_text: clean(el.getAttribute("aria-label") || el.textContent, 60),
        click_element: el.tagName.toLowerCase(),
        click_area: area,
        click_section: clean(section?.id || section?.getAttribute("aria-label"), 40),
        click_target: clean(target, 100),
        page_path: location.pathname,
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}

import { INTERNAL_KEY } from "./analytics-init";

/** True in a browser the owner switched analytics off for by opening any page with ?internal=1 (see lib/analytics-init.ts). */
function isInternal() {
  try {
    return localStorage.getItem(INTERNAL_KEY) === "1";
  } catch {
    return false;
  }
}

export type ClickKind = "showtime" | "book_button" | "other_cinema" | "theatre_site" | "booking_guide" | "offer";

export interface ClickEvent {
  kind: ClickKind;
  /** Destination (the cinema's booking page). */
  url: string;
  movieId?: string;
  theatreId?: string;
  cinemaId?: string;
  format?: string;
  date?: string;
  time?: string;
}

type Gtag = (command: "event", name: string, params: Record<string, string>) => void;
const getGtag = () => (window as unknown as { gtag?: Gtag }).gtag;

// Events fired before Tag Manager has loaded wait here and are sent, in order, the moment it is ready.
const waiting: [string, Record<string, string>][] = [];
let waitTimer: ReturnType<typeof setInterval> | undefined;

/**
 * Sends a Google Analytics event through the Google tag inside the Tag Manager container (see components/Analytics.tsx).
 * Tag Manager loads once the page is idle (lazyOnload), later than the page's own first effects such as TrackView, so an
 * event fired before that waits (up to 20 seconds) instead of being lost. Does nothing when Tag Manager never loads.
 * Empty values are left out.
 */
export function trackEvent(name: string, params: Record<string, string | undefined> = {}) {
  try {
    if (isInternal()) return;
    const clean = Object.fromEntries(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    const gtag = getGtag();
    if (gtag) {
      gtag("event", name, clean);
      return;
    }
    waiting.push([name, clean]);
    if (waitTimer) return;
    let tries = 0;
    waitTimer = setInterval(() => {
      const ready = getGtag();
      if (!ready && ++tries <= 40) return;
      clearInterval(waitTimer);
      waitTimer = undefined;
      const batch = waiting.splice(0);
      if (!ready) return;
      for (const [n, p] of batch) {
        try { ready("event", n, p); } catch {}
      }
    }, 500);
  } catch {}
}

/** Fire-and-forget: sendBeacon survives the new tab opening and page unloads. */
export function trackClick(e: ClickEvent) {
  if (isInternal()) return;
  try {
    let destination = "";
    try { destination = new URL(e.url).hostname; } catch {}
    trackEvent(`${e.kind}_click`, { movie_id: e.movieId, theatre_id: e.theatreId, cinema_id: e.cinemaId, format: e.format, show_date: e.date, show_time: e.time, destination_host: destination, page_path: location.pathname });
  } catch {}
  try {
    const body = JSON.stringify({ ...e, page: location.pathname });
    if (navigator.sendBeacon?.("/api/click", new Blob([body], { type: "application/json" }))) return;
    fetch("/api/click", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  } catch {}
}

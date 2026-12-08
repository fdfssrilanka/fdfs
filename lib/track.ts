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

/**
 * Sends a Google Analytics event through the Google tag inside the Tag Manager container (see components/Analytics.tsx).
 * Does nothing when Tag Manager is not loaded. Empty values are left out.
 */
export function trackEvent(name: string, params: Record<string, string | undefined> = {}) {
  try {
    const gtag = (window as unknown as { gtag?: (command: "event", name: string, params: Record<string, string>) => void }).gtag;
    if (!gtag) return;
    gtag("event", name, Object.fromEntries(Object.entries(params).filter((e): e is [string, string] => !!e[1])));
  } catch {}
}

/** Fire-and-forget: sendBeacon survives the new tab opening and page unloads. */
export function trackClick(e: ClickEvent) {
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

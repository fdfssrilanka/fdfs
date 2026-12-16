"use client";
import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/track";

/**
 * Reports that a film or cinema page was opened, so Google Analytics can rank films and cinemas by visits
 * (page views alone only give the address). Renders nothing. `detail` is the film's language or the cinema's city.
 */
export default function TrackView({ kind, id, title, detail }: { kind: "movie" | "theatre"; id: string; title: string; detail: string }) {
  const sent = useRef("");
  useEffect(() => {
    // React's dev mode runs effects twice on purpose; this keeps one event per page.
    if (sent.current === `${kind}:${id}`) return;
    sent.current = `${kind}:${id}`;
    trackEvent(kind === "movie" ? "view_movie" : "view_theatre", {
      [kind === "movie" ? "movie_id" : "theatre_id"]: id,
      content_type: kind,
      content_name: title.slice(0, 100),
      [kind === "movie" ? "movie_language" : "city"]: detail,
    });
  }, [kind, id, title, detail]);
  return null;
}

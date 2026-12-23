"use client";
import { Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/track";

/**
 * Phones only: a "Buy Tickets" button stuck to the bottom of the screen on a film page. It takes the visitor to the showtimes,
 * and slides away while the showtimes (or the footer) are on screen, so it never covers what it points to.
 */
export default function BuyTicketsBar({ title }: { title: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const targets: Element[] = [];
    for (const el of [document.getElementById("showtimes"), document.querySelector("footer")]) if (el) targets.push(el);
    if (!targets.length) return;
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setHidden(visible.size > 0);
    });
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div
      aria-hidden={hidden}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-200 sm:hidden ${hidden ? "pointer-events-none translate-y-full" : ""}`}
    >
      <a
        href="#showtimes"
        tabIndex={hidden ? -1 : 0}
        onClick={() => trackEvent("buy_tickets_bar", { movie: title })}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-accent text-base font-extrabold text-accent-ink no-underline"
      >
        <Ticket className="size-5" aria-hidden /> Buy Tickets
      </a>
    </div>
  );
}

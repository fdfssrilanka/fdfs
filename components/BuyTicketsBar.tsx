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
    const showtimes = document.getElementById("showtimes");
    const footer = document.querySelector("footer");
    if (!showtimes && !footer) return;
    const reached = new Set<Element>();
    const watch = (el: Element | null, rootMargin: string) => {
      if (!el) return null;
      const io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) reached.add(e.target);
          else reached.delete(e.target);
          setHidden(reached.size > 0);
        },
        { rootMargin },
      );
      io.observe(el);
      return io;
    };
    // The showtimes count as reached only once they are in the top half of the screen: on a short film header their first edge
    // already peeks into the bottom of the first screen, and the button must still be there. The footer counts as soon as it shows.
    const observers = [watch(showtimes, "0px 0px -50% 0px"), watch(footer, "0px")];
    return () => observers.forEach((io) => io?.disconnect());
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

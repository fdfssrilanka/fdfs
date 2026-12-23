"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, X } from "lucide-react";
import { useFavorites } from "./FavoritesProvider";

/** Shown once per visit, right after a signed-out visitor saves something: saving still works, an account just keeps it on every device. */
export default function SavePrompt() {
  const { prompt, dismissPrompt } = useFavorites();
  const pathname = usePathname();
  if (!prompt) return null;
  const next = encodeURIComponent(pathname || "/saved");
  return (
    <div role="status" className={`fixed inset-x-3 ${pathname?.startsWith("/movies/") ? "bottom-20 sm:bottom-3" : "bottom-3"} z-40 mx-auto flex max-w-md items-start gap-3 border border-line bg-surface-2 p-4 shadow-2xl`}>
      <Heart className="mt-0.5 size-5 shrink-0 fill-current text-accent" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-extrabold">Saved on this device</p>
        <p className="mt-0.5 text-muted">Create a free account to keep your saved movies and theatres on your phone and your computer.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Link href={`/account/sign-up?next=${next}`} onClick={() => dismissPrompt(false)} className="inline-flex min-h-10 items-center bg-accent px-4 text-sm font-extrabold text-accent-ink">Sign up</Link>
          <Link href={`/account/sign-in?next=${next}`} onClick={() => dismissPrompt(false)} className="inline-flex min-h-10 items-center border border-line px-4 text-sm font-bold hover:text-accent">Sign in</Link>
          <button type="button" onClick={() => dismissPrompt(true)} className="inline-flex min-h-10 items-center px-2 text-sm font-semibold text-muted hover:text-ink">Not now</button>
        </div>
      </div>
      <button type="button" aria-label="Close" onClick={() => dismissPrompt(false)} className="-mr-2 -mt-2 flex size-10 shrink-0 items-center justify-center text-muted hover:text-ink">
        <X className="size-5" aria-hidden />
      </button>
    </div>
  );
}

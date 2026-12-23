"use client";
import { Heart } from "lucide-react";
import { useFavorites, type SavedKind } from "./FavoritesProvider";
import { trackEvent } from "@/lib/track";

interface Props {
  id: string;
  name: string;
  kind?: SavedKind;
  /** Show the words "Save"/"Saved" next to the heart. */
  label?: boolean;
  /** Dark round button for sitting on top of artwork. */
  overlay?: boolean;
  className?: string;
}

export default function HeartButton({ id, name, kind = "theatre", label = false, overlay = false, className = "" }: Props) {
  const { has, toggle } = useFavorites();
  const saved = has(kind, id);
  const noun = kind === "movie" ? "movie" : "theatre";
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={label ? undefined : saved ? `Remove ${name} from saved ${noun}s` : `Save ${name}`}
      title={saved ? "Saved" : `Save ${noun}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!toggle(kind, id)) return;
        trackEvent(saved ? "remove_from_wishlist" : "add_to_wishlist", { content_type: kind, content_name: name.slice(0, 100), [kind === "movie" ? "movie_id" : "theatre_id"]: id, page_path: location.pathname });
      }}
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-full font-semibold hover:text-accent ${label ? "" : "gap-2 text-sm"} ${overlay ? "size-9 bg-black/70 ring-1 ring-white/25" : label ? "" : "min-h-11 min-w-11"} ${saved ? "text-accent" : overlay ? "text-white" : "text-ink/80"} ${className}`}
    >
      <Heart className={`${overlay ? "size-5" : label ? "size-4 sm:size-6" : "size-6"} ${saved ? "fill-current" : ""}`} aria-hidden />
      {label && (
        <span>
          {saved ? "Saved" : `Save ${noun}`}
          <span className="sr-only"> {name}</span>
        </span>
      )}
    </button>
  );
}

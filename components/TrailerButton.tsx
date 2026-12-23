"use client";
import { Play } from "lucide-react";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { youtubeId } from "@/lib/format";
import TrailerModal from "./TrailerModal";

export default function TrailerButton({ url, title, className = "" }: { url: string; title: string; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!youtubeId(url)) return null;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 px-2 text-xs font-bold text-ink hover:border-accent hover:text-accent sm:min-h-12 sm:gap-2 sm:px-6 sm:text-sm ${className}`}
      >
        <Play className="size-3.5 fill-current sm:size-4" aria-hidden /> {t("hero.watchTrailer")}
      </button>
      {open && <TrailerModal url={url} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

"use client";
import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { trackEvent } from "@/lib/track";

export default function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        trackEvent("share", { method: "native", content_name: title.slice(0, 100), page_path: location.pathname });
        return;
      }
      await navigator.clipboard.writeText(url);
      trackEvent("share", { method: "copy_link", content_name: title.slice(0, 100), page_path: location.pathname });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <button onClick={share} className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 px-2 text-xs font-bold hover:border-accent hover:text-accent sm:min-h-12 sm:gap-2 sm:px-6 sm:text-sm">
      {copied ? <Check className="size-3.5 sm:size-4" aria-hidden /> : <Share2 className="size-3.5 sm:size-4" aria-hidden />} {copied ? "Copied" : "Share"}
    </button>
  );
}

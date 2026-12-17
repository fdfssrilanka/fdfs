import { getDataUpdatedAt } from "@/lib/data";
import { formatUpdated } from "@/lib/format";

/** When the showtimes on the page were last refreshed. A real timestamp from the data files, so readers and crawlers can tell how fresh the page is. */
export default function DataUpdated({ className = "text-xs text-muted" }: { className?: string }) {
  const iso = getDataUpdatedAt();
  return (
    <p className={className}>
      Showtimes last refreshed <time dateTime={iso}>{formatUpdated(iso)}</time> (Sri Lanka time). Confirm the time on the cinema&apos;s booking page before you travel.
    </p>
  );
}

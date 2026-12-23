const TZ = "Asia/Colombo";

export const todayInColombo = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);

export function nowParts(now = new Date()) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  return { date: todayInColombo(now), time: p.replace(/^24/, "00") };
}

export function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Compact label for time buttons: 14:30 -> "2:30p". */
export function formatTimeShort(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}${h < 12 ? "a" : "p"}`;
}

export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export const formatLkr = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** "Mon 8 Dec" */
export function shortDate(date: string) {
  const p = dateParts(date);
  return `${p.day} ${p.num} ${p.month}`;
}

export const isPast = (date: string, time: string, now: { date: string; time: string }) =>
  date < now.date || (date === now.date && time <= now.time);

export function dateParts(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return {
    day: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    num: d.getUTCDate(),
    month: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
  };
}

export function formatRuntime(min: number | null) {
  if (!min) return "";
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}

/** "2 hr 31 min": the runtime spelled out, for the film header. */
export function formatRuntimeLong(min: number | null) {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} hr` : "", m || !h ? `${m} min` : ""].filter(Boolean).join(" ");
}

/** "Tamil · 3D" from a cinema's film address like /movies/avengers-doomsday-tamil-3d; "" when it names neither. */
export function editionLabel(url: string) {
  const parts = (url.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "").toLowerCase().split("-");
  const lang = parts.find((p) => ["sinhala", "tamil", "hindi", "english", "telugu", "malayalam"].includes(p));
  const fmt = parts.find((p) => /^[23]d$/.test(p));
  return [lang ? lang[0].toUpperCase() + lang.slice(1) : "", fmt ? fmt.toUpperCase() : ""].filter(Boolean).join(" · ");
}

export function formatReleaseDate(date: string) {
  if (!date) return "";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** "17 Dec 2026, 11:49 am", in Sri Lanka time. */
export function formatUpdated(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });
}

export const youtubeId = (url: string) => url.match(/(?:v=|embed\/|youtu\.be\/)([\w-]{11})/)?.[1] ?? "";

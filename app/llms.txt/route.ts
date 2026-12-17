import { LANGUAGES, getCities, getComingSoon, getDataUpdatedAt, getNowShowing, getTheatresByCity, hasShowtimes } from "@/lib/data";
import { formatUpdated } from "@/lib/format";
import { movieIndexable } from "@/lib/indexing";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// A plain-text guide for AI assistants and search engines (the llms.txt convention). Built from the same data as the site,
// so the film and cinema lists stay current with every data refresh.
export const dynamic = "force-static";

export function GET() {
  const link = (title: string, path: string, note?: string) => `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
  // Only films with something to show (sessions, or a coming-soon page with a synopsis), matching the sitemap.
  const nowShowing = getNowShowing().filter(movieIndexable);
  const comingSoon = getComingSoon().filter(movieIndexable);
  const cities = getCities()
    .map((c) => ({ ...c, theatres: getTheatresByCity(c.name).filter((t) => hasShowtimes(t.id)) }))
    .filter((c) => c.theatres.length);

  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} lists movie showtimes at cinemas across Sri Lanka (Colombo, Kandy, Jaffna and other towns) in Sinhala, Tamil, English and Hindi. Each session links to the cinema's own booking page; ${SITE_NAME} does not sell tickets.`,
    "",
    "Showtimes are collected from each cinema's public website and refreshed daily where the cinema's site allows it. Always confirm the time on the cinema's booking page before travelling. Times are in Sri Lanka time (Asia/Colombo, UTC+05:30).",
    `Showtimes last refreshed: ${getDataUpdatedAt()} (${formatUpdated(getDataUpdatedAt())}, Sri Lanka time).`,
    "Each film page opens with a plain-language summary (cinemas, cities, dates, listed ticket prices). A film that has left the cinemas keeps a page that says so.",
    "",
    "## Main pages",
    link("Show times today", "/showtimes/today", "every session today, by city and cinema"),
    link("Show times tomorrow", "/showtimes/tomorrow"),
    link("Cinema ticket prices", "/ticket-prices", "lowest listed ticket price at each cinema, compared"),
    link("Now showing", "/movies", "every film currently on, with language, genres and cinemas"),
    link("New releases", "/new-releases"),
    link("Coming soon", "/coming-soon"),
    link("2026 movie releases by month", "/coming-soon/2026"),
    link("All cinemas", "/theatres", "addresses, phone numbers, screens and formats"),
    link("Book movie tickets", "/book-movie-tickets", "which cinema chain to book with, and where"),
    link("Cinema contact numbers", "/cinema-contact-numbers"),
    link("IMAX and premium screens", "/imax"),
    link("Cinema offers", "/offers"),
    link("Film halls by city and town", "/film-halls"),
    link("About the data", "/about", "sources and how often they are refreshed"),
    "",
    "## Data",
    link("Upcoming showtimes (CSV)", "/showtimes.csv", "every upcoming session: film, cinema, date, time, format, booking link"),
    link("Sitemap", "/sitemap.xml"),
    "",
    "## By language",
    ...LANGUAGES.map((l) => link(`${l} films`, `/language/${l.toLowerCase()}`)),
    "",
    `## Now showing (${nowShowing.length})`,
    ...nowShowing.map((m) => link(m.title, `/movies/${m.slug}`, [m.language, m.genres.slice(0, 3).join(", ")].filter(Boolean).join("; "))),
  ];
  if (comingSoon.length) {
    lines.push("", `## Coming soon (${comingSoon.length})`, ...comingSoon.map((m) => link(m.title, `/movies/${m.slug}`, [m.language, m.releaseDate && `releases ${m.releaseDate}`].filter(Boolean).join("; "))));
  }
  lines.push("", "## Cinemas with listed showtimes");
  for (const c of cities) {
    lines.push("", `### ${c.name}`, ...c.theatres.map((t) => link(t.name, `/theatres/${t.slug}`)));
  }
  lines.push("", "## Optional", link("Terms", "/terms"), link("Privacy", "/privacy"), "");

  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

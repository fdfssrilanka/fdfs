import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DataUpdated from "@/components/DataUpdated";
import DayShowtimes, { type DayCity, type DayFilm } from "@/components/DayShowtimes";
import FaqList from "@/components/Faq";
import PageIntro from "@/components/PageIntro";
import { getCinema, getMovieById, getShowtimes, getTheatreById, regionLabel } from "@/lib/data";
import { regionOf } from "@/lib/geo";
import { addDays, shortDate, todayInColombo } from "@/lib/format";
import { joinList } from "@/lib/seo";
import type { Showtime } from "@/lib/types";

const DAYS = ["today", "tomorrow"] as const;
type Day = (typeof DAYS)[number];

export const dynamicParams = false;
export const generateStaticParams = () => DAYS.map((day) => ({ day }));

/** Every session on the given day, grouped city > theatre > film. The day is fixed when the site is built, which happens after each daily data refresh. */
function build(day: Day) {
  const date = day === "today" ? todayInColombo() : addDays(todayInColombo(), 1);
  const sessions = getShowtimes().filter((s) => s.date === date);
  const cities = new Map<string, Map<string, Showtime[]>>();
  for (const s of sessions) {
    const th = getTheatreById(s.theatreId);
    if (!th) continue;
    const city = regionOf(th.city);
    const theatres = cities.get(city) ?? new Map<string, Showtime[]>();
    theatres.set(th.id, [...(theatres.get(th.id) ?? []), s]);
    cities.set(city, theatres);
  }
  const filmTheatres = new Map<string, Set<string>>();
  for (const s of sessions) filmTheatres.set(s.movieId, (filmTheatres.get(s.movieId) ?? new Set()).add(s.theatreId));
  const topFilms = [...filmTheatres].sort((a, b) => b[1].size - a[1].size).map(([id, set]) => ({ movie: getMovieById(id), cinemas: set.size })).filter((f) => f.movie);
  const theatreCount = new Set(sessions.map((s) => s.theatreId)).size;
  return { date, sessions, cities: [...cities].sort((a, b) => [...b[1].values()].flat().length - [...a[1].values()].flat().length), topFilms, theatreCount };
}

export async function generateMetadata({ params }: { params: Promise<{ day: string }> }): Promise<Metadata> {
  const day = (await params).day as Day;
  if (!DAYS.includes(day)) return {};
  const d = build(day);
  const word = day === "today" ? "Today" : "Tomorrow";
  const films = d.topFilms.slice(0, 4).map((f) => f.movie!.title);
  return {
    title: `Movie Show Times ${word} in Sri Lanka (${shortDate(d.date)}) – Cinema Time Table | fdfs.lk`,
    description: d.sessions.length
      ? `Movie show times ${word.toLowerCase()} (${shortDate(d.date)}) at ${d.theatreCount} cinemas across Sri Lanka: ${joinList(films)} and more. Full time table by city with ticket booking links.`
      : `Movie show times ${word.toLowerCase()} in Sri Lanka. Cinema time table by city with ticket booking links.`,
    alternates: { canonical: `/showtimes/${day}` },
    robots: d.sessions.length ? undefined : { index: false, follow: true },
  };
}

export default async function ShowtimesDayPage({ params }: { params: Promise<{ day: string }> }) {
  const day = (await params).day as Day;
  if (!DAYS.includes(day)) notFound();
  const d = build(day);
  const word = day === "today" ? "today" : "tomorrow";
  const other = day === "today" ? "tomorrow" : "today";
  const faq = d.sessions.length
    ? [
        { q: `What movies are showing in Sri Lanka ${word}?`, a: `On ${shortDate(d.date)}, ${d.topFilms.length} films have show times at ${d.theatreCount} cinemas, including ${joinList(d.topFilms.slice(0, 6).map((f) => f.movie!.title))}.` },
        { q: `Which cinemas have show times ${word}?`, a: `${d.theatreCount} cinemas have published show times for ${shortDate(d.date)}, the most in ${joinList(d.cities.slice(0, 3).map(([c]) => c))}. Choose a city below, then a time to go to the cinema's own booking page.` },
        { q: "How do I book a ticket?", a: "Tap a show time on this page to open the cinema's booking page, where you choose seats and pay. fdfs.lk doesn't sell tickets." },
      ]
    : [];

  // Plain data for the client component: city > theatre > film > format > sessions.
  const cards: DayCity[] = d.cities.map(([region, theatres]) => ({
    region,
    label: regionLabel(region),
    theatres: [...theatres]
      .sort((a, b) => b[1].length - a[1].length)
      .flatMap(([theatreId, sessions]) => {
        const th = getTheatreById(theatreId);
        if (!th) return [];
        const films = new Map<string, DayFilm>();
        for (const s of sessions) {
          const m = getMovieById(s.movieId);
          if (!m) continue;
          const film = films.get(m.id) ?? { id: m.id, slug: m.slug, title: m.title, posterUrl: m.posterUrl, language: String(m.language ?? ""), certificate: m.certificate, formats: [] };
          const group = film.formats.find((g) => g.format === s.format) ?? film.formats[film.formats.push({ format: s.format, showtimes: [] }) - 1];
          group.showtimes.push(s);
          films.set(m.id, film);
        }
        return [{ id: th.id, slug: th.slug, name: th.name, address: th.address, chain: getCinema(th.cinemaId)?.name ?? "", films: [...films.values()] }];
      }),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageIntro h1={`Movie show times ${word} in Sri Lanka`}>
        {d.sessions.length
          ? `${shortDate(d.date)}: ${d.sessions.length} show times for ${d.topFilms.length} films at ${d.theatreCount} cinemas. Choose your city, find the cinema and tap a time to book on the cinema's own site.`
          : `No show times are published for ${shortDate(d.date)} yet. Check ${other === "today" ? "today's" : "tomorrow's"} show times or see all movies now showing.`}
      </PageIntro>
      <p className="mb-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
        <Link href={`/showtimes/${other}`} className="text-link underline underline-offset-2">Show times {other}</Link>
        <Link href="/movies" className="text-link underline underline-offset-2">Movies now showing</Link>
        <Link href="/ticket-prices" className="text-link underline underline-offset-2">Cinema ticket prices</Link>
        <Link href="/theatres" className="text-link underline underline-offset-2">All cinemas</Link>
      </p>
      {d.sessions.length > 0 && <DataUpdated className="-mt-5 mb-8 text-xs text-muted" />}

      <DayShowtimes cities={cards} word={word} />

      {faq.length > 0 && <div className="mt-10 max-w-3xl"><FaqList faq={faq} /></div>}
    </div>
  );
}

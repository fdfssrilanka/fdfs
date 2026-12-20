import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FaqList from "@/components/Faq";
import JsonLd from "@/components/JsonLd";
import NewAndComingSoon from "@/components/NewAndComingSoon";
import PageIntro from "@/components/PageIntro";
import Poster from "@/components/Poster";
import PosterCard from "@/components/PosterCard";
import TheatreList from "@/components/TheatreList";
import { getAreas, getArea, getCities, getCity, getMoviesAtTheatre, getMoviesInCity as moviesInCity, getPremiumFormats, newestFirst, getTag, getTheatresByCity, regionLabel, regionSlug } from "@/lib/data";
import { shortDate } from "@/lib/format";
import { regionOf } from "@/lib/geo";
import { cityIndexable, robotsFor, townIndexable } from "@/lib/indexing";
import { joinList, theatreNames } from "@/lib/seo";
import { getNearTown, getNearTowns, hallsNear } from "@/lib/nearby";
import { SITE_URL } from "@/lib/site";
import { timetable } from "@/lib/timetable";
import type { Movie, Theatre } from "@/lib/types";

// Newest films first, so descriptions and lists lead with what just opened.
const getMoviesInCity = (city: string) => newestFirst(moviesInCity(city));

export const dynamicParams = false;
// Three kinds of place share this address: a district or city ("kandy", "colombo"), a town with its own cinema ("kiribathgoda"),
// and a town people search for that has none ("nugegoda"). Slugs never repeat across them (checked in generateStaticParams).
export const generateStaticParams = () => {
  const slugs = [...getCities().map((c) => c.slug), ...getAreas().map((a) => a.slug), ...getNearTowns().map((n) => n.slug)];
  return [...new Set(slugs)].map((slug) => ({ slug }));
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const near = getNearTown(slug);
  const city = near ? undefined : getCity(slug);
  const area = near || city ? undefined : getArea(slug);
  const canonical = `/film-halls/${slug}`;
  if (near) {
    const halls = hallsNear(near.at, 3);
    return {
      title: `Film Halls Near ${near.name} – Nearest Cinemas & Show Times | fdfs.lk`,
      description: `Nearest film halls to ${near.name}: ${joinList(halls.map((h) => `${h.theatre.name} (about ${h.km} km)`))}. Movies showing, show times and how to book.`,
      alternates: { canonical },
    };
  }
  if (city) {
    const theatres = getTheatresByCity(city.name);
    const movies = getMoviesInCity(city.name);
    return {
      title: `Film Halls in ${city.label} – Cinemas, Movies Showing & Time Table Today | fdfs.lk`,
      description: `${theatres.length} cinema${theatres.length === 1 ? "" : "s"} in ${city.label} (${joinList(theatres.slice(0, 3).map((t) => theatreNames(t).short))}): show times today and tomorrow${movies.length ? `, with ${joinList(movies.slice(0, 3).map((m) => m.title))} and more` : ""}, addresses and booking links.`,
      robots: robotsFor(cityIndexable(city.name)),
      alternates: { canonical },
    };
  }
  if (!area) return {};
  const n = area.theatres.length;
  return {
    title: `Film Halls & Cinemas in ${area.name} – Show Times & Tickets | fdfs.lk`,
    description: `${n} cinema${n === 1 ? "" : "s"} in ${area.name}: ${joinList(area.theatres.slice(0, 3).map((t) => t.name))}. Movies showing, time table, addresses and ticket booking links.`,
    robots: robotsFor(townIndexable(area.theatres)),
    alternates: { canonical },
  };
}

const grid = "mb-10 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6";

/** What's playing at each hall today (or on its next day with shows), in plain text, for searches like "kandy film hall time table today". */
function TimeTables({ theatres, where }: { theatres: Theatre[]; where: string }) {
  const rows = theatres.map((th) => ({ th, tt: timetable(th.id) })).filter((r) => r.tt.films.length).sort((a, b) => b.tt.films.length - a.tt.films.length).slice(0, 12);
  if (!rows.length) return null;
  const today = rows.some((r) => r.tt.date === r.tt.today);
  return (
    <section aria-labelledby="timetables" className="mb-10">
      <h2 id="timetables" className="mb-1 text-xl font-extrabold">{today ? `Show times today in ${where}` : `Next show times in ${where}`}</h2>
      <p className="mb-4 text-sm text-muted">As published by each cinema. Open a cinema for the full week and a booking link.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.map(({ th, tt }) => (
          <div key={th.id} className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="font-bold"><Link href={`/theatres/${th.slug}`} className="hover:text-accent">{theatreNames(th).short}</Link> <span className="text-sm font-normal text-muted">{tt.date === tt.today ? "today" : shortDate(tt.date!)}</span></h3>
            <ul className="mt-3 space-y-3">
              {tt.films.slice(0, 6).map((f) => (
                <li key={f.title} className="flex gap-3">
                  <Link href={`/movies/${f.movie.slug}`} className="w-14 shrink-0 self-start overflow-hidden rounded-md border border-line hover:border-accent">
                    <Poster src={f.movie.posterUrl} title={f.title} sizes="56px" />
                  </Link>
                  <div className="min-w-0 text-sm">
                    <Link href={`/movies/${f.movie.slug}`} className="font-semibold hover:text-accent">{f.title}</Link>
                    <p className="mt-0.5 leading-relaxed text-muted">{f.times.slice(0, 6).join(" · ")}</p>
                  </div>
                </li>
              ))}
            </ul>
            {tt.films.length > 6 && <p className="mt-2 text-xs"><Link href={`/theatres/${th.slug}`} className="text-link underline underline-offset-2">and {tt.films.length - 6} more films at {theatreNames(th).short}</Link></p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function MovieGrid({ movies, where }: { movies: Movie[]; where: string }) {
  if (!movies.length) return null;
  return (
    <>
      <h2 className="mb-3 text-xl font-extrabold">Movies showing in {where}</h2>
      <div className={grid}>
        {movies.map((m) => <PosterCard key={m.id} movie={m} tag={getTag(m)} formats={getPremiumFormats(m.id)} />)}
      </div>
    </>
  );
}

const hallList = (theatres: Theatre[], km?: Map<string, number>) => (
  <div className="mb-10">
    <TheatreList theatres={theatres} detailed km={km} />
  </div>
);

const itemList = (name: string, theatres: Theatre[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  itemListElement: theatres.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/theatres/${t.slug}`, name: t.name })),
});

export default async function FilmHallsPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const near = getNearTown(slug);
  if (near) return <NearPage name={near.name} at={near.at} />;
  const city = getCity(slug);
  if (city) return <RegionPage name={city.name} label={city.label} />;
  const area = getArea(slug);
  if (!area) notFound();
  return <TownPage name={area.name} theatres={area.theatres} />;
}

function RegionPage({ name, label }: { name: string; label: string }) {
  const theatres = getTheatresByCity(name);
  const movies = getMoviesInCity(name);
  const towns = getAreas().filter((a) => regionOf(a.theatres[0].city) === name);
  const withTimes = theatres.filter((t) => timetable(t.id).films.length);
  const faq = [
    { q: `Which film halls and cinemas are in ${label}?`, a: `fdfs.lk lists ${theatres.length} cinema${theatres.length === 1 ? "" : "s"} in ${label}, including ${joinList(theatres.slice(0, 8).map((t) => theatreNames(t).short))}.` },
    ...(movies.length ? [{ q: `What movies are showing in ${label} today?`, a: `Movies with show times in ${label} include ${joinList(movies.slice(0, 6).map((m) => m.title))}. The time table above shows each cinema's sessions.` }] : []),
    ...(withTimes.length ? [{ q: `Which ${label} cinemas publish show times online?`, a: `${joinList(withTimes.slice(0, 8).map((t) => theatreNames(t).short))}. For other halls, open the cinema's page for its contact number and booking link.` }] : []),
    { q: `How do I book tickets for a film hall in ${label}?`, a: "Open a cinema, pick a show time and you'll go to the cinema's own booking page to choose seats and pay. fdfs.lk doesn't sell tickets. Smaller halls take bookings by phone." },
  ];
  return (
    <>
    <div className="mx-auto max-w-7xl px-4 pt-8">
      <JsonLd data={itemList(`Film halls and cinemas in ${label}`, theatres)} />
      <PageIntro h1={`Film halls and cinemas in ${label}`}>
        {`${theatres.length} cinema${theatres.length === 1 ? "" : "s"} in ${label}`}{movies.length ? ` with ${movies.length} movie${movies.length === 1 ? "" : "s"} showing` : ""}: time table today, addresses, ticket booking links and contact numbers.{" "}
        <Link href="/showtimes/today" className="text-link underline underline-offset-2">Show times today across Sri Lanka</Link>.
      </PageIntro>
      <TimeTables theatres={theatres} where={label} />
      <h2 className="mb-3 text-xl font-extrabold">All cinemas in {label}</h2>
      {hallList(theatres)}
      {towns.length > 0 && (
        <div className="mb-10">
          <h2 className="mb-2 text-xl font-extrabold">Film halls by town in {label}</h2>
          <p className="text-sm leading-loose">
            {towns.map((a, i) => <span key={a.slug}>{i > 0 && " · "}<Link href={`/film-halls/${a.slug}`} className="text-link underline underline-offset-2">{a.name}</Link></span>)}
          </p>
        </div>
      )}
      <MovieGrid movies={movies} where={label} />
      <div className="max-w-3xl"><FaqList faq={faq} /></div>
    </div>
    <NewAndComingSoon />
    </>
  );
}

function TownPage({ name, theatres }: { name: string; theatres: Theatre[] }) {
  const region = regionOf(theatres[0].city);
  const movies = newestFirst([...new Map(theatres.flatMap((t) => getMoviesAtTheatre(t.id)).map((m) => [m.id, m])).values()]);
  const names = joinList(theatres.map((t) => t.name));
  const faq = [
    { q: `Which cinemas are in ${name}?`, a: `${name} has ${theatres.length === 1 ? "one cinema" : `${theatres.length} cinemas`} listed on fdfs.lk: ${names}.` },
    ...(movies.length ? [{ q: `What movies are showing in ${name}?`, a: `Movies with show times in ${name} include ${joinList(movies.slice(0, 6).map((m) => m.title))}.` }] : []),
    { q: `How do I book tickets for a film hall in ${name}?`, a: "Open a cinema to see its show times and booking link, or call the cinema if it doesn't publish show times online. fdfs.lk doesn't sell tickets." },
  ];
  return (
    <>
    <div className="mx-auto max-w-7xl px-4 pt-8">
      <JsonLd data={itemList(`Film halls and cinemas in ${name}`, theatres)} />
      <PageIntro h1={`Film halls and cinemas in ${name}`}>
        {`${theatres.length} cinema${theatres.length === 1 ? "" : "s"} in ${name}`}{movies.length ? ", with movies showing today and the time table" : ""}. Find the nearest film hall, its address and how to book.{" "}
        <Link href={`/film-halls/${regionSlug(region)}`} className="text-link underline underline-offset-2">More cinemas in {regionLabel(region)}</Link>.
      </PageIntro>
      <TimeTables theatres={theatres} where={name} />
      <h2 className="mb-3 text-xl font-extrabold">Cinemas in {name}</h2>
      {hallList(theatres)}
      <MovieGrid movies={movies} where={name} />
      <div className="max-w-3xl"><FaqList faq={faq} /></div>
    </div>
    <NewAndComingSoon />
    </>
  );
}

/** A town people search for ("nugegoda film hall") that has no cinema of its own: the closest listed halls instead. */
function NearPage({ name, at }: { name: string; at: { lat: number; lng: number } }) {
  const halls = hallsNear(at);
  const nearest = halls[0];
  const movies = newestFirst([...new Map(halls.flatMap((h) => getMoviesAtTheatre(h.theatre.id)).map((m) => [m.id, m])).values()]);
  const withTimes = halls.filter((h) => getMoviesAtTheatre(h.theatre.id).length);
  const faq = [
    { q: `Is there a film hall in ${name}?`, a: `fdfs.lk has no cinema listed in ${name} itself. The nearest${nearest ? ` is ${nearest.theatre.name}, about ${nearest.km} km away` : " halls are listed above"}.` },
    { q: `What is the nearest cinema to ${name}?`, a: `By straight-line distance: ${joinList(halls.slice(0, 4).map((h) => `${h.theatre.name} (about ${h.km} km)`))}. Road distance is longer.` },
    ...(withTimes.length ? [{ q: `Which cinemas near ${name} have show times online?`, a: `${joinList(withTimes.map((h) => h.theatre.name))}. Open one to see what's on and book on the cinema's own site.` }] : []),
  ];
  return (
    <>
    <div className="mx-auto max-w-7xl px-4 pt-8">
      <PageIntro h1={`Film halls near ${name}`}>
        {`There's no cinema listed in ${name} itself, so these are the ${halls.length} nearest film halls, closest first`}{movies.length ? ", with the movies they're showing" : ""}. Distances are approximate and in a straight line.{" "}
        <Link href="/film-halls" className="text-link underline underline-offset-2">All film halls by city and town</Link>.
      </PageIntro>
      <TimeTables theatres={halls.map((h) => h.theatre)} where={`halls near ${name}`} />
      <h2 className="mb-3 text-xl font-extrabold">Nearest cinemas to {name}</h2>
      {hallList(halls.map((h) => h.theatre), new Map(halls.map((h) => [h.theatre.id, h.km])))}
      <MovieGrid movies={movies} where={`halls near ${name}`} />
      <div className="max-w-3xl"><FaqList faq={faq} /></div>
    </div>
    <NewAndComingSoon />
    </>
  );
}

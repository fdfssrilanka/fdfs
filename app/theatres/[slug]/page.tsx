import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrackedLink from "@/components/TrackedLink";
import { ExternalLink, MapPin, Phone } from "lucide-react";
import AdSquare from "@/components/AdSquare";
import { BadgeRow } from "@/components/ExperienceBadge";
import SpecBadge from "@/components/SpecBadge";
import FaqList from "@/components/Faq";
import OfferTag from "@/components/OfferTag";
import OffersSection from "@/components/OffersSection";
import HeartButton from "@/components/HeartButton";
import JsonLd from "@/components/JsonLd";
import TheatreMovies from "@/components/TheatreMovies";
import Link from "next/link";
import { getCinema, getMovieById, getTown, slugify, getMoviesAtTheatre, getOffersForCinemas, getShowtimesForTheatre, getTheatre, getTheatres } from "@/lib/data";
import { formatLkr, formatTime, shortDate, todayInColombo } from "@/lib/format";
import { ALSO_KNOWN_AS, joinList, theatreNames } from "@/lib/seo";
import { getChainForTheatre } from "@/lib/chains";
import { host, SITE_URL } from "@/lib/site";
import { t } from "@/lib/i18n";

export const dynamicParams = false;
export const generateStaticParams = () => getTheatres().map((x) => ({ slug: x.slug }));

/** Today's sessions at a theatre (or the first day after today that has any), grouped by film: what a searcher for "show time today" wants to read. */
function timetable(theatreId: string) {
  const today = todayInColombo();
  const all = getShowtimesForTheatre(theatreId).filter((s) => s.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const date = all[0]?.date;
  const byFilm = new Map<string, string[]>();
  for (const s of all.filter((x) => x.date === date)) {
    const title = getMovieById(s.movieId)?.title;
    if (title) byFilm.set(title, [...(byFilm.get(title) ?? []), formatTime(s.time)]);
  }
  return { date, today, films: [...byFilm].map(([title, times]) => ({ title, times: [...new Set(times)] })) };
}

const priceSentence = (th: { priceFrom?: number; priceTo?: number; priceAsOf?: string }, short: string) =>
  th.priceFrom
    ? `Lowest ticket prices at ${short} run from ${formatLkr(th.priceFrom)}${th.priceTo && th.priceTo > th.priceFrom ? ` to ${formatLkr(th.priceTo)}` : ""} depending on the screen, day and time (as listed on BookMyShow${th.priceAsOf ? ` on ${shortDate(th.priceAsOf)}` : ""}). Confirm the price on the booking page.`
    : "";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const th = getTheatre((await params).slug);
  if (!th) return {};
  const { short, title } = theatreNames(th);
  const hasTimes = getShowtimesForTheatre(th.id).length > 0;
  const dirOnly = th.source === "nfc" && !hasTimes;
  const tt = timetable(th.id);
  const films = tt.films.slice(0, 3).map((f) => f.title);
  return {
    title: dirOnly
      ? `${title} – Cinema in ${th.city}: Contact Number & Address | fdfs.lk`
      : hasTimes
      ? `${title} – Show Times Today, Time Table & Tickets | fdfs.lk`
      : `${title} – Now Showing, Ticket Booking & Contact | fdfs.lk`,
    description: dirOnly
      ? `${th.name}, a cinema in ${th.address || th.city}${th.details ? ` (${th.details})` : ""}.${th.phone ? ` Contact number ${th.phone}: call to ask what's showing.` : ""}`
      : hasTimes && films.length
      ? `${short} show times ${tt.date === tt.today ? "today" : shortDate(tt.date!)}: ${joinList(films)}${tt.films.length > 3 ? " and more" : ""}. Time table${th.priceFrom ? `, tickets from ${formatLkr(th.priceFrom)}` : ""} and booking link for ${th.name}, ${th.city}.`
      : hasTimes
      ? `Movies at ${short}: show times, time table and online ticket booking for ${th.name} in ${th.city}.`
      : `${th.name} in ${th.city}: address, contact number, formats and a link to the cinema's own site for show times and online ticket booking.`,
    alternates: { canonical: `/theatres/${th.slug}` },
  };
}

export default async function TheatrePage({ params }: { params: Promise<{ slug: string }> }) {
  const th = getTheatre((await params).slug);
  if (!th) notFound();
  const cinema = getCinema(th.cinemaId)!;
  const showtimes = getShowtimesForTheatre(th.id);
  const movies = getMoviesAtTheatre(th.id);
  const { short, title } = theatreNames(th);
  const specs = th.specs ?? [];
  const exps = th.experiences.filter((e) => !(specs.includes("AC") && e === "Air Conditioned") && !(specs.includes("3D") && e === "3D"));
  const site = host(th.bookingUrl ?? cinema.website);
  const fbOnly = site.includes("facebook.com");
  const dirOnly = th.source === "nfc" && showtimes.length === 0;
  const place = th.address.toLowerCase().includes(th.city.toLowerCase()) ? th.address : [th.address, th.city].filter(Boolean).join(", ");

  const tt = timetable(th.id);
  const price = priceSentence(th, short);
  const faq = [
    ...(tt.films.length ? [{ q: `What time are the shows at ${short} ${tt.date === tt.today ? "today" : `on ${shortDate(tt.date!)}`}?`, a: `${tt.date === tt.today ? "Today" : shortDate(tt.date!)} at ${short}: ${tt.films.slice(0, 6).map((f) => `${f.title} at ${joinList(f.times.slice(0, 5))}`).join("; ")}${tt.films.length > 6 ? "; and more" : ""}. Times are as published by the cinema; confirm on the booking page.` }] : []),
    ...(price ? [{ q: `How much are tickets at ${short}?`, a: price }] : []),
    ...(th.phone ? [{ q: `What is the ${short} contact number?`, a: `The phone number for ${th.name} is ${th.phone}.` }] : []),
    ...(movies.length ? [{ q: `What movies are showing at ${short}?`, a: `${short} currently has showtimes for ${joinList(movies.slice(0, 8).map((m) => m.title))}${movies.length > 8 ? " and more" : ""}. Pick a date above to see the times.` }] : []),
    th.source === "nfc" && !th.bookingUrl
      ? { q: `How do I find out what's showing at ${short}?`, a: th.phone ? `${short} doesn't publish showtimes online that we can list. Call ${th.phone} to ask what's on.` : `${short} doesn't publish showtimes online that we can list. Ask the cinema directly.` }
      : fbOnly
        ? { q: `How do I find out what's showing at ${short}?`, a: `${short} posts its schedule on its Facebook page${th.phone ? ` and answers calls on ${th.phone}` : ""}. fdfs.lk doesn't sell tickets.` }
        : { q: `How do I book tickets at ${short}?`, a: `Choose a movie and showtime on fdfs.lk, then book on ${site}, ${cinema.name}'s own booking site. fdfs.lk doesn't sell tickets.` },
    ...(th.experiences.length ? [{ q: `What formats does ${short} have?`, a: `${short} offers ${joinList(th.experiences)}.` }] : []),
    ...(place ? [{ q: `Where is ${short}?`, a: `${th.name} is at ${place}.` }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:grid lg:grid-cols-[minmax(0,56rem)_300px] lg:justify-between lg:gap-8">
      <div className="min-w-0">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "MovieTheater",
          name: th.name,
          alternateName: [title, ...(ALSO_KNOWN_AS[th.id] ?? [])],
          url: `${SITE_URL}/theatres/${th.slug}`,
          telephone: th.phone || undefined,
          address: { "@type": "PostalAddress", streetAddress: th.address || undefined, addressLocality: th.city, addressCountry: "LK" },
          hasMap: th.mapsUrl,
          priceRange: th.priceFrom ? `${formatLkr(th.priceFrom)}${th.priceTo && th.priceTo > th.priceFrom ? ` - ${formatLkr(th.priceTo)}` : ""}` : undefined,
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{cinema.name}</p>
        {getOffersForCinemas([th.cinemaId]).length > 0 && <OfferTag />}
      </div>
      <h1 className="mt-1 font-display text-4xl uppercase leading-none sm:text-5xl">{th.name}</h1>
      <p className="mt-2 flex items-start gap-2 text-muted"><MapPin aria-hidden className="mt-1 size-4 shrink-0" /> {place}</p>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink/80">
        {showtimes.length
          ? `Movies at ${short} today and this week: see what's showing at ${th.name}, compare showtimes by date and format, then book tickets online on ${site}.`
          : dirOnly && !th.bookingUrl
            ? `${th.name} is a cinema in ${th.address || th.city}. Showtimes aren't published online, so contact the cinema to find out what's on.`
            : fbOnly
              ? `${th.name} is a cinema in ${th.city}. Showtimes aren't published in a form we can list, so check its Facebook page or call to see what's on.`
              : `${th.name} is a cinema in ${th.city}. Showtimes aren't published in a form we can list yet, so use ${site} to see what's on and to book tickets online.`}
      </p>
      {th.details && !specs.length && <p className="mt-2 text-sm font-semibold text-ink/80">{th.details}</p>}
      {(ALSO_KNOWN_AS[th.id] ?? []).length > 0 && <p className="mt-2 text-sm text-muted">Also searched as: {(ALSO_KNOWN_AS[th.id] ?? []).join(" · ")}</p>}
      {getTown(th) && <p className="mt-2 text-sm"><Link href={`/areas/${slugify(getTown(th)!)}`} className="text-link underline underline-offset-2">All film halls and cinemas in {getTown(th)}</Link></p>}
      {getChainForTheatre(th) && <p className="mt-2 text-sm"><Link href={`/cinemas/${getChainForTheatre(th)!.slug}`} className="text-link underline underline-offset-2">All {getChainForTheatre(th)!.name} locations</Link></p>}
      <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
        <HeartButton id={th.id} name={th.name} label className="border border-line px-4" />
        <a href={th.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-link hover:underline"><MapPin className="size-4" aria-hidden /> {t("movie.viewMap")}</a>
        {th.phone && <a href={`tel:${th.phone}`} className="inline-flex min-h-11 items-center gap-1.5 hover:text-accent"><Phone className="size-4" aria-hidden /> {th.phone}</a>}
      </div>
      {specs.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {specs.map((x) => <SpecBadge key={x} spec={x} />)}
        </div>
      )}
      {exps.length > 0 && (
        <div className="mt-3">
          <BadgeRow names={exps} />
        </div>
      )}

      <OffersSection offers={getOffersForCinemas([th.cinemaId])} className="mt-8" />

      {tt.films.length > 0 && (
        <section aria-labelledby="timetable" className="mt-8 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <h2 id="timetable" className="text-xl font-extrabold">{short} show times {tt.date === tt.today ? "today" : shortDate(tt.date!)}</h2>
          <p className="mt-1 text-xs text-muted">Time table for {shortDate(tt.date!)}. Pick another date below.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {tt.films.map((f) => (
              <li key={f.title}><span className="font-bold">{f.title}</span>: <span className="text-ink/80">{f.times.join(" · ")}</span></li>
            ))}
          </ul>
        </section>
      )}
      {price && (
        <section aria-labelledby="prices" className="mt-4 rounded-2xl border border-line p-4 sm:p-5">
          <h2 id="prices" className="text-base font-extrabold">{short} ticket prices</h2>
          <p className="mt-1 text-sm text-ink/80">{price} <Link href="/ticket-prices" className="text-link underline underline-offset-2">Compare cinema ticket prices</Link></p>
        </section>
      )}
      <h2 className="mb-1 mt-10 text-xl font-extrabold">Movies at {short} today</h2>
      {showtimes.length > 0 ? (
        <TheatreMovies movies={movies} showtimes={showtimes} />
      ) : (
        <div className="mt-3 rounded-2xl border border-dashed border-line p-6">
          <p className="text-sm text-muted">{dirOnly && !th.bookingUrl ? "Showtimes for this cinema aren't published online. Call to ask what's on." : t("theatre.noShowtimes")}</p>
          {th.bookingUrl || !dirOnly ? (
            <TrackedLink href={th.bookingUrl ?? cinema.bookingSite} track={{ kind: "theatre_site", theatreId: th.id, cinemaId: cinema.id }} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-accent-ink">
              {t("theatre.visitSite", { site })} <ExternalLink className="size-4" aria-hidden />
            </TrackedLink>
          ) : th.phone ? (
            <a href={`tel:${th.phone}`} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-accent-ink">
              <Phone className="size-4" aria-hidden /> Call {th.phone}
            </a>
          ) : null}
          {th.source === "nfc" && <p className="mt-4 text-xs text-muted">{th.confirmed ? "Listed in the National Film Corporation's cinema directory and a second directory, with a matching phone number or name and town. Confirm opening before you go." : "Listed in the National Film Corporation's cinema directory only. Confirm opening before you go."}</p>}
        </div>
      )}
      <div className="mt-10 max-w-3xl"><FaqList faq={faq} /></div>
      </div>
      <AdSquare />
    </div>
  );
}

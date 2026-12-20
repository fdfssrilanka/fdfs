import type { Metadata } from "next";
import Link from "next/link";
import CityFilter from "@/components/CityFilter";
import FaqList from "@/components/Faq";
import NewAndComingSoon from "@/components/NewAndComingSoon";
import PageIntro from "@/components/PageIntro";
import PosterCard from "@/components/PosterCard";
import { TheatreItem } from "@/components/TheatreList";
import { getMovies, getShowtimes, getTheatresWithExperience, regionLabel } from "@/lib/data";
import { regionOf } from "@/lib/geo";
import { joinList, theatreNames } from "@/lib/seo";

export const metadata: Metadata = {
  title: "IMAX Cinema in Sri Lanka – IMAX Movies & Showtimes | fdfs.lk",
  description: "IMAX movie theater listings in Sri Lanka: which cinemas have IMAX screens, which movies are playing in IMAX and their showtimes.",
  alternates: { canonical: "/imax" },
};

export default function ImaxPage() {
  const theatres = getTheatresWithExperience("IMAX");
  const ids = new Set(getShowtimes().filter((s) => s.format === "IMAX").map((s) => s.movieId));
  const movies = getMovies().filter((m) => ids.has(m.id));
  const regionById = new Map(theatres.map((x) => [x.id, regionOf(x.city)]));
  const movieRegions = new Map<string, Set<string>>();
  for (const s of getShowtimes()) {
    const r = s.format === "IMAX" ? regionById.get(s.theatreId) : undefined;
    if (r) movieRegions.set(s.movieId, (movieRegions.get(s.movieId) ?? new Set()).add(r));
  }
  const names = joinList(theatres.map((x) => theatreNames(x).short));
  const faq = [
    { q: "Where can I watch IMAX movies in Sri Lanka?", a: `Cinemas listing an IMAX screen include ${names}. Open a theatre to see its movies and showtimes.` },
    { q: "Which movies are showing in IMAX?", a: movies.length ? `Right now, ${joinList(movies.map((m) => m.title))}.` : "No IMAX showtimes are published at the moment." },
    { q: "How do I book IMAX tickets?", a: "Pick an IMAX movie, choose an IMAX showtime and book on the cinema's own site. IMAX seats and prices are set by the cinema." },
  ];
  return (
    <>
    <div className="mx-auto max-w-7xl px-4 pt-8">
      <PageIntro h1="IMAX cinema in Sri Lanka">Find an IMAX movie theater near you, see which movies are playing in IMAX, and jump to the cinema to book tickets.</PageIntro>
      <CityFilter
        labels={Object.fromEntries(theatres.map((x) => [regionOf(x.city), regionLabel(regionOf(x.city))]))}
        cinemaHeading="IMAX theatres"
        movieHeading="Movies in IMAX"
        cinemas={theatres.map((x) => ({ id: x.id, regions: [regionOf(x.city)], node: <TheatreItem theatre={x} detailed /> }))}
        movies={movies.map((m) => ({ id: m.id, regions: [...(movieRegions.get(m.id) ?? [])], node: <PosterCard movie={m} formats={["IMAX"]} /> }))}
      />
      <div className="max-w-3xl"><FaqList faq={faq} /></div>
      <p className="mt-6 text-sm text-muted">Looking for something else? See <Link href="/theatres" className="text-link underline underline-offset-2">all cinemas</Link>.</p>
    </div>
    <NewAndComingSoon />
    </>
  );
}

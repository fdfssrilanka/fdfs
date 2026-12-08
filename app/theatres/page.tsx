import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/PageIntro";
import TheatreCard from "@/components/TheatreCard";
import TheatresNearYou from "@/components/TheatresNearYou";
import { getCinema, getCities, getTheatres, getTheatresByCity } from "@/lib/data";
import { getChains } from "@/lib/chains";

export const metadata: Metadata = {
  title: "Cinemas Near Me in Sri Lanka – Cinema Halls & Movie Theatres by City | fdfs.lk",
  description: "Find cinemas near you in Sri Lanka, or browse cinema halls and movie theatres by city: addresses, IMAX, Gold Class and Dolby Atmos screens, showtimes and links to book tickets.",
  alternates: { canonical: "/theatres" },
};

export default function TheatresPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageIntro h1="Cinema halls and movie theatres in Sri Lanka">Find a city cinema by town, with addresses, premium formats and links to showtimes and online booking.</PageIntro>
      <p className="mb-8 max-w-3xl text-sm leading-loose">
        Browse <Link href="/film-halls" className="text-link underline underline-offset-2">film halls by city and town</Link>,{" "}
        {getChains().map((c) => (
          <span key={c.slug}><Link href={`/cinemas/${c.slug}`} className="text-link underline underline-offset-2">{c.name}</Link>, </span>
        ))}
        or look up <Link href="/cinema-contact-numbers" className="text-link underline underline-offset-2">cinema contact numbers</Link>.
      </p>
      <TheatresNearYou theatres={getTheatres()} chains={Object.fromEntries(getTheatres().map((x) => [x.cinemaId, getCinema(x.cinemaId)?.name ?? ""]))} cities={getCities().map((c) => c.name)} />
      {getCities().map((c) => (
        <section key={c.slug} className="mb-8">
          <h2 className="mb-3 text-xl font-extrabold"><Link href={`/film-halls/${c.slug}`} className="hover:text-accent">{c.label}</Link></h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {getTheatresByCity(c.name).map((x) => (
              <TheatreCard key={x.id} theatre={x} chain={getCinema(x.cinemaId)?.name} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FaqList from "@/components/Faq";
import Poster from "@/components/Poster";
import PageIntro from "@/components/PageIntro";
import { getMovies } from "@/lib/data";
import { formatReleaseDate, todayInColombo } from "@/lib/format";
import { joinList } from "@/lib/seo";
import type { Movie } from "@/lib/types";

export const dynamicParams = false;

const dated = (year: string) => getMovies().filter((m) => m.releaseDate.startsWith(`${year}-`)).sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.title.localeCompare(b.title));
const years = () => [...new Set(getMovies().map((m) => m.releaseDate.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort();
const monthName = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export const generateStaticParams = () => years().map((year) => ({ year }));

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }): Promise<Metadata> {
  const year = (await params).year;
  const list = dated(year);
  if (!list.length) return {};
  return {
    title: `${year} Movie Releases in Sri Lanka – Release Dates by Month | fdfs.lk`,
    description: `${list.length} movies released or releasing in Sri Lankan cinemas in ${year}, by month, with release dates, languages and show times: ${joinList(list.slice(0, 3).map((m) => m.title))} and more.`,
    alternates: { canonical: `/coming-soon/${year}` },
  };
}

function byMonth(list: Movie[]) {
  const groups = new Map<string, Movie[]>();
  for (const m of list) groups.set(m.releaseDate.slice(0, 7), [...(groups.get(m.releaseDate.slice(0, 7)) ?? []), m]);
  return [...groups.entries()];
}

export default async function ReleasesYearPage({ params }: { params: Promise<{ year: string }> }) {
  const year = (await params).year;
  const list = dated(year);
  if (!list.length) notFound();
  const today = todayInColombo();
  const months = byMonth(list);
  const upcoming = list.filter((m) => m.releaseDate > today);
  const latest = months[months.length - 1];
  const others = years().filter((y) => y !== year);
  const faq = [
    ...(upcoming.length ? [{ q: `What movies are releasing in Sri Lanka in the rest of ${year}?`, a: `Next up: ${joinList(upcoming.slice(0, 5).map((m) => `${m.title} (${formatReleaseDate(m.releaseDate)})`))}.` }] : []),
    ...(latest ? [{ q: `Which movies released in ${monthName(latest[0])}?`, a: `${joinList(latest[1].slice(0, 8).map((m) => m.title))}${latest[1].length > 8 ? ` and ${latest[1].length - 8} more` : ""}.` }] : []),
    { q: `Is this the full ${year} movie list?`, a: `It lists the ${list.length} films that Sri Lankan cinemas have published release dates for, from ${monthName(months[0][0])}. Films are added as cinemas list them, and a date can move.` },
    { q: "Where do the release dates come from?", a: "From the cinemas' own websites. Open a film for its show times at every cinema once tickets go on sale." },
  ];
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <PageIntro h1={`${year} movie releases in Sri Lanka`}>
        {`${list.length} movies released or releasing in Sri Lankan cinemas in ${year}, month by month, in Sinhala, Tamil, English and Hindi. The list starts in ${monthName(months[0][0])}, the earliest film our cinemas currently list. `}
        <Link href="/coming-soon" className="text-link underline underline-offset-2">Upcoming movies</Link>{", "}
        <Link href="/new-releases" className="text-link underline underline-offset-2">new releases</Link>{" and "}
        <Link href="/movies" className="text-link underline underline-offset-2">movies now showing</Link>.
      </PageIntro>
      {months.map(([ym, films]) => (
        <section key={ym} aria-labelledby={`m-${ym}`} className="mb-8">
          <h2 id={`m-${ym}`} className="mb-3 text-xl font-extrabold">{monthName(ym)} <span className="text-sm font-normal text-muted">({films.length} film{films.length === 1 ? "" : "s"})</span></h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {films.map((m) => (
              <li key={m.id}>
                <Link href={`/movies/${m.slug}`} className="flex gap-3 rounded-xl border border-line bg-surface p-2 hover:border-accent">
                  <span className="block w-14 shrink-0 overflow-hidden rounded-md"><Poster src={m.posterUrl} title={m.title} sizes="56px" /></span>
                  <span className="min-w-0 text-sm">
                    <span className="block truncate font-bold">{m.title}</span>
                    <span className="block text-muted">{formatReleaseDate(m.releaseDate)} · {m.language}{m.genres.length ? ` · ${m.genres.slice(0, 2).join(", ")}` : ""}</span>
                    <span className="block text-xs text-muted">{m.releaseDate > today ? "Coming soon" : m.status === "now_showing" ? "Now showing" : "Released"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {others.length > 0 && <p className="mb-8 text-sm">Other years: {others.map((y, i) => <span key={y}>{i > 0 && " · "}<Link href={`/coming-soon/${y}`} className="text-link underline underline-offset-2">{y} releases</Link></span>)}</p>}
      <div className="max-w-3xl"><FaqList faq={faq} /></div>
    </div>
  );
}

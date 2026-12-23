import Link from "next/link";
import PosterCard from "@/components/PosterCard";
import Poster from "@/components/Poster";
import { getNowShowing, getPremiumFormats, getTag } from "@/lib/data";
import { formatReleaseDate, formatRuntime } from "@/lib/format";
import type { RetiredMovie } from "@/lib/types";

/** Page for a film that has left the cinemas we list. Visitors who followed an old link (from search or an AI answer) get a straight answer and the films that are on. */
export default function RetiredMoviePage({ movie }: { movie: RetiredMovie }) {
  const nowShowing = getNowShowing().filter((m) => m.posterUrl).slice(0, 12);
  const h2 = "mb-3 text-base font-extrabold uppercase tracking-wide sm:text-lg";
  const link = "text-link underline underline-offset-2";
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-x-4 gap-y-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-6">
        <div className="overflow-hidden rounded-lg border border-line">
          <Poster src={movie.posterUrl} title={movie.title} sizes="176px" priority />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-4xl uppercase leading-none sm:text-6xl">{movie.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/85">
            {movie.releaseDate && <span>Released {formatReleaseDate(movie.releaseDate)}</span>}
            {movie.runtimeMin && <span>{formatRuntime(movie.runtimeMin)}</span>}
            {movie.genres.length > 0 && <span>{movie.genres.join(" · ")}</span>}
            {movie.language && <span className="rounded bg-link2 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">{movie.language}</span>}
          </p>
          <p className="mt-4 max-w-2xl leading-relaxed text-ink/90">
            {movie.title} isn&apos;t showing at any cinema fdfs.lk lists right now. We last had showtimes for it on {formatReleaseDate(movie.lastListed)}. Films often leave cinemas after a few weeks; if it comes back, its showtimes will appear on this page again.
          </p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            <Link href="/showtimes/today" className={link}>Show times today</Link>
            <Link href="/movies" className={link}>All movies now showing</Link>
            <Link href="/coming-soon" className={link}>Coming soon</Link>
            <Link href="/ticket-prices" className={link}>Cinema ticket prices</Link>
          </p>
        </div>
      </div>

      {movie.synopsis && (
        <section className="mt-10 max-w-3xl" aria-labelledby="about-film">
          <h2 id="about-film" className={h2}>About {movie.title}</h2>
          <p className="leading-relaxed text-ink/85">{movie.synopsis}</p>
          <dl className="mt-4 space-y-1.5 text-sm">
            {movie.director && <div className="flex gap-2"><dt className="font-bold uppercase">Director:</dt><dd className="text-ink/85">{movie.director}</dd></div>}
            {movie.cast.length > 0 && <div className="flex gap-2"><dt className="font-bold uppercase">Cast:</dt><dd className="text-ink/85">{movie.cast.join(", ")}</dd></div>}
          </dl>
        </section>
      )}

      {nowShowing.length > 0 && (
        <section className="mt-10" aria-labelledby="on-now">
          <h2 id="on-now" className={h2}>Movies showing in Sri Lanka now</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {nowShowing.map((m) => <PosterCard key={m.id} movie={m} tag={getTag(m)} formats={getPremiumFormats(m.id)} />)}
          </div>
        </section>
      )}
    </div>
  );
}

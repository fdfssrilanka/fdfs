import type { MetadataRoute } from "next";
import { LANGUAGES, getAreas, getCities, getDataUpdatedAt, getGenrePages, getMovies, getTheatres } from "@/lib/data";
import { cityIndexable, languageIndexable, listIndexable, movieIndexable, theatreIndexable, townIndexable } from "@/lib/indexing";
import { getChains } from "@/lib/chains";
import { getNearTowns } from "@/lib/nearby";
import { EXPERIENCE_PAGES } from "@/lib/experience-pages";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  // Pages built from showtimes change with every data refresh, so they carry the time of the last refresh (data/meta.json),
  // not the build time: a build for a code change alone does not change what the pages say, and a date that moves for no reason stops being believed.
  // Pages that don't depend on showtimes (legal pages) carry no date, so the dates we do send stay believable.
  // Pages with nothing of ours on them (no showtimes) are left out entirely, see lib/indexing.ts: they are noindex, so listing them would only invite a crawl that ends in a decline.
  const lastModified = new Date(getDataUpdatedAt());
  const u = (path: string, priority: number, fresh = true) => ({ url: `${SITE_URL}${path}`, priority, ...(fresh ? { lastModified } : {}) });
  return [
    u("/", 1),
    u("/showtimes/today", 0.9),
    u("/showtimes/tomorrow", 0.8),
    u("/ticket-prices", 0.8),
    u("/movies", 0.9),
    u("/theatres", 0.8),
    u("/film-halls", 0.8),
    u("/experiences", 0.7),
    u("/coming-soon", 0.7),
    u("/imax", 0.7),
    u("/offers", 0.6),
    u("/book-movie-tickets", 0.7, false),
    u("/cinema-contact-numbers", 0.5, false),
    u("/about", 0.3, false),
    u("/advertise", 0.3, false),
    u("/terms", 0.2, false),
    u("/privacy", 0.2, false),
    u("/cookies", 0.2, false),
    ...LANGUAGES.filter(languageIndexable).map((l) => u(`/language/${l.toLowerCase()}`, 0.7)),
    ...getChains().map((c) => u(`/cinemas/${c.slug}`, 0.7)),
    ...getGenrePages().filter((g) => listIndexable(g.movies)).map((g) => u(`/genres/${g.slug}`, 0.5)),
    ...getCities().filter((c) => cityIndexable(c.name)).map((c) => u(`/film-halls/${c.slug}`, 0.8)),
    ...getAreas().filter((a) => townIndexable(a.theatres)).map((a) => u(`/film-halls/${a.slug}`, 0.6)),
    ...getNearTowns().map((n) => u(`/film-halls/${n.slug}`, 0.5)),
    u("/new-releases", 0.8),
    ...[...new Set(getMovies().map((m) => m.releaseDate.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort().map((y) => u(`/coming-soon/${y}`, 0.7)),
    ...EXPERIENCE_PAGES.map((page) => u(`/experiences/${page.slug}`, 0.6)),
    ...getMovies().filter(movieIndexable).map((m) => ({
      ...u(`/movies/${m.slug}`, 0.8),
      ...(m.posterUrl ? { images: [new URL(m.posterUrl, SITE_URL).toString()] } : {}),
    })),
    ...getTheatres().filter(theatreIndexable).map((x) => u(`/theatres/${x.slug}`, 0.7)),
  ];
}

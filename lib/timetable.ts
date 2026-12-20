import { getMovieById, getShowtimesForTheatre } from "./data";
import { formatTime, todayInColombo } from "./format";
import type { Movie } from "./types";

/** Today's sessions at a theatre (or the first day after today that has any), grouped by film: what a searcher for "show time today" wants to read. */
export function timetable(theatreId: string) {
  const today = todayInColombo();
  const all = getShowtimesForTheatre(theatreId).filter((s) => s.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const date = all[0]?.date;
  const byFilm = new Map<string, { movie: Movie; times: string[] }>();
  for (const s of all.filter((x) => x.date === date)) {
    const movie = getMovieById(s.movieId);
    if (movie) byFilm.set(movie.title, { movie, times: [...(byFilm.get(movie.title)?.times ?? []), formatTime(s.time)] });
  }
  return { date, today, films: [...byFilm].map(([title, { movie, times }]) => ({ title, movie, times: [...new Set(times)] })) };
}

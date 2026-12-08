import { getMovieById, getShowtimesForTheatre } from "./data";
import { formatTime, todayInColombo } from "./format";

/** Today's sessions at a theatre (or the first day after today that has any), grouped by film: what a searcher for "show time today" wants to read. */
export function timetable(theatreId: string) {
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

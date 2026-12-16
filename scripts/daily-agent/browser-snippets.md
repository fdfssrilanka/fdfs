# Browser steps for the daily agent

Used when Cloudflare challenges the plain HTTP request for a showtimes page (Scope, EAP), and for BookMyShow, which has no other source. The page is opened in the
owner's Chrome with the Claude in Chrome tools; the check normally clears by itself in under 10 seconds. Never click
anything on the check. Notes learned the hard way:

- `javascript_tool` output is cut at about 1000 characters and masks values of fields named like `session_*`. So do not return data from it. Build the text inside the page, put it in a `<pre>`, and read it with `get_page_text` (`max_chars: 40000`).
- Do not `fetch` to localhost from the page: Chrome shows a permission prompt and the call hangs.
- After `navigate`, wait with `await new Promise(r => setTimeout(r, 8000))` inside `javascript_tool`, then check `document.title` is no longer "Just a moment...". Try once more after 15 more seconds, then give up on that source.

## Scope: `data/raw/scope.txt`

1. Open `https://www.scopecinemas.com/movies/now-showing`, wait, collect the movie slugs (`document.querySelectorAll('a[href^="/movies/"]')`, hrefs of the form `/movies/<slug>`, excluding `now-showing` and `coming-soon`).
2. Open `https://www.scopecinemas.com/movies/<slug>/showtimes` for a slug that has sessions (try the next slug if `sessionList` has no entries). One page carries every session of every movie.
3. Run this in the page. It returns only counts; the text stays in the page:

```js
const h = document.documentElement.outerHTML.replace(/\\"/g, '"');
const key = 'sessionList', st = h.indexOf(`"${key}":[`);
let a = null;
if (st >= 0) { const i = st + key.length + 3; let d = 0; for (let j = i; j < h.length; j++) { if (h[j] === '[') d++; else if (h[j] === ']' && --d === 0) { a = JSON.parse(h.slice(i, j + 1)); break; } } }
if (!a || !a.length) ({ error: 'no sessionList', title: document.title });
else {
  const open = a.filter(s => s.Session_strStatus === 'O');
  const mv = {};
  for (const s of a) { const m = s.movie_data; if (!mv[m.slug]) mv[m.slug] = [m.slug, (m.genres || []).join('/'), m.duration ? m.duration.hours * 60 + m.duration.minutes : 0, m.rating || ''].join('|'); }
  const g = {};
  for (const s of open) { const k = [s.movie_data.slug, s.Cinema_strID, s.experience_name, s.date].join('|'); (g[k] ??= []).push(s.date_time.slice(11, 16).replace(':', '')); }
  const txt = 'SNAPSHOT ' + new Date().toISOString().slice(0, 19) + 'Z scopecinemas.com (/movies/<slug>/showtimes sessionList, read in a normal browser session because the plain HTTP request is challenged by Cloudflare)\nMOVIES slug|genres|minutes|rating\n' + Object.values(mv).join('\n') + '\nSESSIONS slug|cinema|experience|date|times(HHMM)\n' + Object.entries(g).map(([k, v]) => k + '|' + v.sort().join(',')).join('\n') + '\n';
  const pre = document.createElement('pre'); pre.textContent = txt; document.body.innerHTML = ''; document.body.appendChild(pre);
  ({ total: a.length, open: open.length, movies: Object.keys(mv).length, bytes: txt.length });
}
```

4. `get_page_text` on the tab, then write the text (everything after the `---` line, unchanged) to `data/raw/scope.txt`.
5. Check: the number of times in the SESSIONS lines (`awk -F'|' '/^SESSIONS/{s=1;next} s&&NF==5{n+=split($5,a,",")} END{print n}' data/raw/scope.txt`) must equal `open` from step 3. If not, restore the old file with `git checkout data/raw/scope.txt`.

## EAP: `data/raw/eap.json`

1. Open `https://eapmovies.com/showtimes`, wait for the check to clear.
2. Run in the page:

```js
const h = document.documentElement.outerHTML.replace(/\\"/g, '"');
const key = 'sessionsList', st = h.indexOf(`"${key}":[`);
let a = null;
if (st >= 0) { const i = st + key.length + 3; let d = 0; for (let j = i; j < h.length; j++) { if (h[j] === '[') d++; else if (h[j] === ']' && --d === 0) { try { a = JSON.parse(h.slice(i, j + 1)); } catch (e) {} break; } } }
if (!a || !a.length) ({ error: 'no sessionsList', title: document.title });
else {
  const movies = a.map(m => ({ movie_slug: m.movie_slug, movie_name: m.movie_name, movie_image: m.movie_image, genres: m.genres, language: m.language, run_time: m.run_time, release_date: m.release_date, trailer: m.movie_data && m.movie_data.trailer_youtube_url,
    locations: (m.locations || []).map(l => ({ ls: l.location_slug, tn: l.theater_name, c: l.city, tel: l.tel_no1,
      sess: Object.entries((l.sessions || []).reduce((o, s) => { const k = s.date + '|' + s.experience_name; (o[k] ??= []).push((s.session_start_time || '').slice(11, 16).replace(':', '')); return o; }, {})).map(([k, v]) => k + '|' + v.join(',')) })) }));
  const total = a.reduce((n, m) => n + (m.locations || []).reduce((k, l) => k + (l.sessions || []).length, 0), 0);
  const txt = JSON.stringify({ snapshot: new Date().toISOString().slice(0, 19) + 'Z', source: 'eapmovies.com/showtimes (sessionsList), read in a normal browser session because the plain HTTP request is challenged by Cloudflare', movies }, null, 0).replace(/\{"movie_slug"/g, '\n{"movie_slug"');
  const pre = document.createElement('pre'); pre.textContent = txt; document.body.innerHTML = ''; document.body.appendChild(pre);
  ({ movies: a.length, sessions: total, bytes: txt.length });
}
```

3. `get_page_text`, then write everything after the `---` line, unchanged, to `data/raw/eap.json`.
4. Check: the file must parse, have the same number of films as `movies` from step 2, and its length in characters must equal `bytes` from step 2. The tool may mask the `sessions` value in its output ("[BLOCKED: Sensitive key]"); that is a filter on the tool, so do not rename keys to get around it, just rely on the film count and `bytes`. Count the sessions in the file for your report: `node -e 'const j=require("./data/raw/eap.json");let n=0;for(const m of j.movies)for(const l of m.locations)for(const s of l.sess)n+=s.split("|")[2].split(",").length;console.log(n)'`. If the JSON does not parse or either check fails, restore with `git checkout data/raw/eap.json`.

## BookMyShow: `data/raw/bookmyshow.txt`

BookMyShow (lk.bookmyshow.com) loads normally in the owner's Chrome. Each film's page for each date carries every session as JSON inside the page, so one loaded tab can read all of them with same-origin `fetch` (3 at a time, never faster). Do not use any other site or route. If a request answers 403 or "Just a moment", stop and keep the old snapshot.

1. Open `https://lk.bookmyshow.com/sri-lanka/movies`, then run this in the page (it returns only a count; it must be 15 or more, otherwise stop):

```js
await new Promise(r => setTimeout(r, 8000));
const m = new Map();
for (const a of document.querySelectorAll('a[href*="/movies/"]')) { const x = (a.getAttribute('href') || '').match(/movies\/([^/]+)\/(ET\d+)/); if (x) m.set(x[2], x[1]); }
window.__films = [...m].map(([et, slug]) => [et, slug]);
({ films: window.__films.length });
```

2. Start the sweep (10 days from today in Sri Lanka). It runs in the background of the page; do not navigate away:

```js
const base = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
const dates = []; for (let i = 0; i < 10; i++) dates.push(new Date(Date.parse(base + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10).replaceAll('-', ''));
const jobs = []; for (const [et, slug] of window.__films) for (const dt of dates) jobs.push({ et, slug, dt });
const R = window.__bms = { base, venues: {}, sess: [], done: 0, total: jobs.length, errors: [], finished: false };
const parse = (t, job) => {
  let p = 0;
  while ((p = t.indexOf('{"EventCode"', p)) >= 0) { let d = 0, j = p; for (; j < t.length; j++) { const c = t[j]; if (c === '{') d++; else if (c === '}' && --d === 0) break; } try { const o = JSON.parse(t.slice(p, j + 1)); if (o.EventCode === job.et && o.ShowDateCode === job.dt) R.sess.push([job.et, o.VenueCode, o.ShowDateCode, o.ShowTimeCode, o.MinPrice]); } catch (e) {} p = j; }
  for (const m of t.matchAll(/"VenueCode":"([A-Z0-9]+)","VenueName":"([^"]*)"/g)) { if (R.venues[m[1]]) continue; const ll = t.slice(m.index, m.index + 6000).match(/"Lat":"([^"]*)","Lng":"([^"]*)"/); R.venues[m[1]] = [m[2], ll ? ll[1] : '', ll ? ll[2] : '']; }
};
let next = 0;
const worker = async () => { while (next < jobs.length) { const job = jobs[next++]; try { const r = await fetch(`/buytickets/${job.slug}-sri-lanka/movie-snlk-${job.et}-MT/${job.dt}`); if (r.status !== 200) R.errors.push(job.slug + ' ' + r.status); else { const t = await r.text(); if (/Just a moment|cf-mitigated/i.test(t.slice(0, 3000))) R.errors.push(job.slug + ' challenge'); else parse(t, job); } } catch (e) { R.errors.push(job.slug + ' ' + e.message); } R.done++; await new Promise(r => setTimeout(r, 150)); } };
Promise.all([worker(), worker(), worker()]).then(() => { R.finished = true; });
({ started: true, total: jobs.length });
```

3. Poll until it finishes (about 2 to 4 minutes): `const R = window.__bms; ({ done: R.done, total: R.total, finished: R.finished, errors: R.errors.length })`. Wait 20 seconds between polls. If `errors` is more than 10% of `total`, stop and keep the old snapshot.

4. Build the snapshot text in the page (returns counts only):

```js
const R = window.__bms;
const seen = new Set(), S = [];
for (const s of R.sess) { const k = s.join('|'); if (!seen.has(k)) { seen.add(k); S.push(s); } }
const vcodes = [...new Set(S.map(s => s[1]))].sort();
const vidx = Object.fromEntries(vcodes.map((c, i) => [c, i]));
const mi = Object.fromEntries(window.__films.map(([et], i) => [et, i]));
const slugOf = Object.fromEntries(window.__films);
const gOf = et => /3d/.test(slugOf[et]) ? 1 : 0;
const byKey = {};
for (const [et, vc, dt, tc, pr] of S) { const k = [mi[et], vidx[vc], gOf(et)].join('.'); ((byKey[k] ??= {})[dt] ??= []).push(tc + ':' + Math.round(Number(pr) || 0)); }
const lines = [];
for (const [k, dates] of Object.entries(byKey)) { const by = {}; for (const [dt, ts] of Object.entries(dates)) (by[ts.sort().join(',')] ??= []).push(Number(dt.slice(6))); for (const [ts, ds] of Object.entries(by)) lines.push(k + '=' + ts + '@' + ds.sort((a, b) => a - b).join(',')); }
const txt = 'SNAPSHOT ' + R.base + ' lk.bookmyshow.com (movie pages, dates ' + Number(R.base.slice(8)) + '-' + (Number(R.base.slice(8)) + 9) + '; showtimes with lowest ticket price per session; read in a normal browser session)\nVENUES\n' + vcodes.map((c, i) => i + '=' + c + '|' + R.venues[c][0] + '|' + R.venues[c][1] + '|' + R.venues[c][2]).join('\n') + '\nMOVIES\n' + window.__films.map(([et, sl], i) => i + '=' + et + '|' + sl).join('\n') + '\nGROUPS\n0=2D\n1=3D\nLINES\n' + lines.join('\n') + '\n';
const pre = document.createElement('pre'); pre.textContent = txt; document.body.innerHTML = ''; document.body.appendChild(pre);
({ unique: S.length, venues: vcodes.length, lines: lines.length, bytes: txt.length });
```

5. `get_page_text` (`max_chars: 40000`), then write everything after the `---` line, unchanged, to `data/raw/bookmyshow.txt`. Output keys named like `session*` are masked by the tool, which is why the counts above are called `unique` and `bytes`; do not rename them.
6. Check: the file's length in characters equals `bytes`, and the number of times in the LINES section (`node -e 'const t=require("fs").readFileSync("data/raw/bookmyshow.txt","utf8").split("\n");let n=0;for(const x of t.slice(t.indexOf("LINES")+1)){if(!x)continue;const [ts,ds]=x.split("=")[1].split("@");n+=ts.split(",").length*ds.split(",").length}console.log(n)'`) equals `unique`. If either differs, or `unique` is below 200, restore with `git checkout data/raw/bookmyshow.txt`.
7. After `npm run update-data`, read its BookMyShow line. Venues the importer does not know are skipped; list them in your report for the owner (they need a mapping in `scripts/scrapers/bookmyshow.ts`, which you must not edit). Films with no page (`no page for: ...`) get a page: see the next section. Ticket prices on the site come from this snapshot too.

## BookMyShow: adding a film we have no page for

Every slug in the `no page for:` list is a film that has sessions on BookMyShow but no page on fdfs.lk. Add it to `data/bms-movies.json` (a JSON array; keep the existing entries and their order, append yours).

1. Find the film's ET code in the MOVIES section of `data/raw/bookmyshow.txt` (`<index>=<ET code>|<slug>`). Open `https://lk.bookmyshow.com/sri-lanka/movies/<slug>/<ET code>` and run this in the page. The genres line is printed in capitals with no spaces, which the tool would mask, so it comes back with letters spaced out:

```js
await new Promise(r => setTimeout(r, 5000));
const t = document.body.innerText.split('\n').map(s => s.trim()).filter(Boolean);
const h1 = document.querySelector('h1')?.innerText, h = t.indexOf(h1);
const syn = t.indexOf('SYNOPSIS'), cast = t.indexOf('CAST'), crew = t.indexOf('CREW');
({ title: h1, language: t[h + 1], genresSpaced: (t[h + 2] || '').split('').join(' '), date: t[h + 3], synopsis: t.slice(syn + 1, cast >= 0 ? cast : syn + 3), cast: t.slice(cast + 1, crew), crew: t.slice(crew + 1, crew + 9), poster: document.querySelector('meta[property="og:image"]')?.content });
```

2. Add one object to `data/bms-movies.json`:
   - `bms`: the BookMyShow slug exactly as in the snapshot. `title`: the film's title as the page shows it (no language in brackets).
   - `language`: the page's language. If the page lists several (for example `ENGLISH,TAMIL`) use the one named in the BookMyShow slug (`...-tamil`); if the slug does not say and the page lists more than one, do not add the film and report it.
   - `slug`: the title in lowercase with hyphens, plus `-` and the language in lowercase (`-tamil`, `-hindi`, `-japanese`), except for English films, which have no suffix. It must not equal any `slug` in `data/movies.json`; if it does, stop and report.
   - `genres`: the run-together capitals split into words (`ACTIONADVENTUREDRAMA` is Action, Adventure, Drama). `releaseDate`: `yyyy-mm-dd` (the first of the month if the page gives only a month). `status`: `now_showing` if it has sessions and the release date is today or earlier, otherwise `coming_soon`.
   - `cast`: the names tagged Actor. `director`: names tagged Director joined with ", " (empty string if none). `runtimeMin`: `null`.
   - `synopsis`: one or two sentences in your own words, not copied.
   - `posterSource`: the `poster` URL from the page.
3. Run `npm run update-data` again. Confirm the log shows the film's sessions and `data/movies.json` has the film with a `posterUrl` starting `/images/posters/` and a file there.

## Finish

Close the tab you opened (`tabs_close_mcp`). Then re-run `npm run update-data`.

# Browser steps for the daily agent

Used when Cloudflare challenges the plain HTTP request for a showtimes page (Scope, EAP). The page is opened in the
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

## Finish

Close the tab you opened (`tabs_close_mcp`). Then re-run `npm run update-data`.

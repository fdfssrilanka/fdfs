# AI search (ChatGPT, Gemini, Perplexity, Copilot, Claude)

How fdfs.lk is made easy for AI assistants to read, quote and send people to, and how to measure it.

## How each assistant finds the site

| Assistant | Looks at | What helps |
|---|---|---|
| ChatGPT search | OpenAI's own crawler (OAI-SearchBot) plus Bing's index | Crawlable pages, fresh data, quotable answers near the top. IndexNow pings Bing. |
| Gemini, Google AI Overviews | Google's index | Pages being indexed in Google (see `docs/` and the memory note on Search Console). |
| Copilot | Bing's index | Bing Webmaster Tools verified, sitemap submitted, IndexNow. |
| Perplexity | Its own crawler (PerplexityBot) plus search indexes | Same as above. |
| Claude (web search) | Brave Search (as widely reported) | Brave indexes by crawling; no submission exists. |

## What is in place

- `robots.txt` names every AI crawler and allows it (`app/robots.ts`). Cloudflare does not add its own blocks (checked in AI Crawl Control).
- `/llms.txt` (`app/llms.txt/route.ts`): site summary, main pages, every film and cinema that has showtimes, and the last refresh time.
- `/showtimes.csv`: every upcoming session in one file.
- Film pages open with a plain-language summary: cinemas, cities, date range, the cheapest listed ticket price per format and which cinema it is at, and when the data was last refreshed. The FAQ repeats it (and is in the page's JSON-LD).
- JSON-LD: `WebPage` with `dateModified`, `Movie`, up to 12 `ScreeningEvent` (with `price` in LKR when known), `MovieTheater`, `FAQPage`.
- **The refresh time is real.** `data/meta.json` holds `showtimesUpdatedAt`, written by `scripts/update-data.ts` and `scripts/apply-bms.ts` on every data refresh. It feeds the visible "Showtimes last refreshed" line (`components/DataUpdated.tsx`), JSON-LD `dateModified`, `llms.txt`, and the sitemap `lastmod`. The sitemap used to carry the build time, identical on every URL.
- **Films that leave the cinemas keep a page.** Film pages used to 404 as soon as a film dropped out of `data/movies.json`, and ChatGPT kept sending visitors to them (15% of tracked AI visits in the first measurement, 2026-12-17). `scripts/lib/retire.ts` (called by `update-data`) now copies each dropped film into `data/retired-movies.json`. `/movies/{slug}` for those renders `components/RetiredMovie.tsx`: "not showing right now, last listed on ...", the synopsis, and the films that are on. It is `noindex, follow` and out of the sitemap. When a cinema merely renamed the film (same title, new slug, for example `kotu-sinhala` to `kotu-sinhala-eap`) the record has a `successor` and `next.config.ts` redirects the old address (307) to it. A film that comes back is removed from the archive. Entries expire after 180 days (`KEEP_DAYS`).

## Measuring

- **Google Analytics 4** (property 568049842, Chrome `authuser=2`): Reports, Acquisition, Traffic acquisition. GA files ChatGPT referrals under the "AI Assistant" channel (source `chatgpt.com / ai-assistant`). Landing page report shows which pages those visits start on.
- **Cloudflare, AI Crawl Control, Metrics** (dashboard for fdfs.lk, account fdfssrilanka@gmail.com): which AI bots crawl, how often, status codes, most-crawled paths. Filter the "Most crawled paths" table by 4xx or 5xx to find what crawlers fail on.
- **Cloudflare, Workers, fdfs, Metrics**: error rate and error causes for the Worker.

### Baseline, 2026-12-17

- GA4, last 28 days (tracking only started on 7 Dec): 734 sessions, **590 from ChatGPT (80%)**, 122 direct, 11 Google organic, 6 Brave. Nothing from Gemini, Perplexity, Copilot or Claude.
- Top ChatGPT landing pages: `/movies/avengers-doomsday` (113), `/`, `/showtimes/today`, then individual film and cinema pages. 132 distinct landing pages.
- 95 of the 650 sessions in the top 71 landing pages (15%) were on film URLs that now 404 (before the retired-film pages above).
- Cloudflare, last 7 days: ~11k AI crawler requests. OAI-SearchBot 9.5k, GPTBot 621, ChatGPT-User 126, BingBot 111, Bytespider 40, all others 61.
- Worker, last 24 h: 20k requests, 5xx rate 1.3% (196 HTTP 500, 57 HTTP 503). Causes: "Exceeded CPU limit" 64, uncaught exception 30, client disconnected 45. The Worker is on the free plan; the Workers Paid plan removes the CPU limit (see the Cloudflare migration memory note). 5xx hits real pages (/, /about, /movies), so crawlers and visitors both see them.

## Not done (needs the owner)

- Workers Paid plan ($5 a month) to stop CPU-limit errors.
- Bing Webmaster Tools: verify fdfs.lk and submit the sitemap (Copilot and ChatGPT lean on Bing's index).
- Social and business profiles (Facebook, Instagram, X, YouTube, Google Business Profile) to add as `sameAs` on the Organization JSON-LD. None is in the repo.
- The "today" and "tomorrow" pages are fixed when the site is built, after the daily refresh at about 07:00 Sri Lanka time. Between Sri Lanka midnight and that rebuild they still show yesterday's date.

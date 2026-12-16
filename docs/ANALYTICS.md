# Analytics events

Every event is sent with `trackEvent` in `lib/track.ts` (a gtag call picked up by the Google tag inside Tag Manager
container `GTM-TG6DLS2K`, GA4 property `G-9SJVFMD0YB`). A browser opened once with `?internal=1` sends nothing.
Add new events through `trackEvent`; do not add Tag Manager event tags. Events and parameters are listed here because
GA only reports a parameter in its reports after it is registered as a custom dimension (GA Admin > Custom definitions).

| Event | Sent when | Parameters |
|---|---|---|
| `showtime_click`, `book_button_click`, `other_cinema_click`, `theatre_site_click`, `booking_guide_click`, `offer_click` | a link to a cinema's booking page or site is clicked (`TrackedLink`) | `movie_id`, `theatre_id`, `cinema_id`, `format`, `show_date`, `show_time`, `destination_host`, `page_path` |
| `ui_click` | any other button or link is clicked (`ClickTracker`) | `click_text`, `click_element`, `click_area`, `click_section`, `click_target`, `page_path` |
| `view_movie` | a film page is opened (`TrackView`) | `movie_id`, `content_type`=movie, `content_name` (title), `movie_language` |
| `view_theatre` | a cinema page is opened (`TrackView`) | `theatre_id`, `content_type`=theatre, `content_name`, `city` |
| `search` | Enter, the search button, or a result is used in the header search | `search_term`, `result_count`, and for a chosen result `content_type` (movie/theatre) and `content_name` |
| `select_city` | the city is changed in the header or on a film page, or found with "use my location" | `city`, `method` (select, film_page, locate) |
| `select_date` | a date tab is chosen (`DateStrip`) | `show_date`, `page_path` |
| `select_format` | a format chip (2D, 3D, IMAX...) is chosen on a film page | `format` |
| `add_to_wishlist`, `remove_from_wishlist` | the heart is used to save or unsave a film or cinema | `content_type` (movie/theatre), `content_name`, `movie_id` or `theatre_id`, `page_path` |
| `share` | the Share button succeeds | `method` (native, copy_link), `content_name`, `page_path` |
| `trailer_play` | the trailer window is opened | `content_name`, `page_path` |

Key events (conversions) in GA: `showtime_click`, `book_button_click`, `other_cinema_click`, `theatre_site_click`.

Custom dimensions registered in GA (event scope): click_text, click_area, click_section, click_target, click_element,
movie_id, theatre_id, cinema_id, format, show_date, show_time, destination_host, content_type, content_name,
movie_language, city, method.

`search_term` is the text typed in the header search (lower-cased, 40 characters at most). GA refuses to register it as
a custom dimension ("Failed to save custom definition", tried 2026-12-16 under two different names, so the parameter
itself is rejected). It is probably because GA already reads `search_term` into its built-in "Search term" dimension;
check that dimension in Explore once data arrives. Nothing typed in any other field is ever sent. Tag Manager loads lazily (`lazyOnload`, after the page is idle), later than `view_movie` / `view_theatre`, which fire as the page
hydrates. `trackEvent` therefore holds an event until `window.gtag` exists (checks every 0.5 s for up to 20 s) and then
sends it; without that, those two events were silently dropped on the live site (found 2026-12-16).
The privacy page (`app/privacy/page.tsx`) describes these events; keep it in step when adding one.

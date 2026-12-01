# MUNI Arrivals Widget

An [Übersicht](https://tracesof.net/uebersicht/) desktop widget for macOS that shows live Muni bus arrival times. It is a single file, `muni-arrivals.jsx`.

## What it tracks

Stops are chosen per user. `WATCH` in the file is empty by default (example entry in a comment); the user's own list lives in `~/.muni-widget-stops` and is edited with the widget's + and × buttons. Do not commit a personal stop list or home location.

- SFMTA gives each direction its own stop ID (inbound and outbound stops differ even on the same corner).
- Stop IDs come from the SFMTA route pages (sfmta.com/routes/<route>) or 511's stops list.

## How it works

- Übersicht runs the widget's `command`: one `/usr/bin/curl -s --compressed` call to the 511.org StopMonitoring API for the whole agency, filtered to the watched stops by an inline python script.
- `render` shows, per watched stop, the next `MAX_PER_STOP` (3) arrivals. The python filter picks each visit's time as `ExpectedArrivalTime`, then `ExpectedDepartureTime`, then `AimedArrivalTime`, then `AimedDepartureTime` (terminal departures only have the departure fields), and drops trips whose `DestinationName` equals the stop name (they end there and can't be boarded). It also passes `Occupancy` (`occ`), whether a vehicle is tracked (`trk` = `VehicleRef` present) and whether the trip starts at this stop (`term` = `OriginName` equals the stop name).
- Markers: an amber dot for standing-room-only (`Occupancy` standingAvailable/full/...), a `~` before untracked times (`!trk`; normal at terminals and for buses far off, 511 has no explicit live/scheduled flag), and a footer legend only when a marker is showing. An untracked, non-terminal time is hidden when a tracked bus of the same line is within 2 minutes (probable duplicate).
- Titles for stops come from 511 data (`autoTitle`), with route names ordered by line number to match the badge. When a stop has more than one line, each time gets a line tag; lines are remembered per stop in localStorage `muniLines` (`rememberLines`) so tags persist on days when only one line runs.
- Endpoint: `https://api.511.org/transit/StopMonitoring?api_key=KEY&agency=SF&format=json` (add `&stopCode=STOP` for a single stop).

- The header ↻ button refetches everything on demand (`run` from `uebersicht` + `updateState`). Manual refreshes count toward the rate limit. The footer shows 511's `RateLimit-Remaining` header when present (the user asked for that), else a local tally in localStorage `muniReqs`; the header is erratic (likely per-server counters). Limit confirmed as 60 via `RateLimit-Limit`.

## Settings (top of `muni-arrivals.jsx`)

- `API_KEY`: free 511.org token (https://511.org/open-data/token). Keep it out of version control; do not commit a real token.
- `WATCH`: the default cards (empty in the repo), each `{ lines: [...], label, stop, where }`. Used until the stop list is changed in the widget.
- **Adding/removing stops in the widget:** `+` in the header opens a stop-ID box; `×` on a card removes it. The list is saved to `~/.muni-widget-stops` (space-separated IDs; delete the file to go back to `WATCH`). Added stops get their name and lines from 511's data. Each add/remove costs 1 request. Typing into the box works for the user (it depends on Übersicht giving the widget keyboard focus); fallback if not is `echo "12345 67890" > ~/.muni-widget-stops`.
- `HOME`: `{ lat, lon }` of the user's home, used for the "≈ N min walk · X mi" line on each card (straight-line distance +30% for streets, ~3 mph). Personal data: do not commit real coordinates. Stop coordinates are cached in `~/.muni-widget-geo.json`; with `HOME` set, a stop not in the cache triggers one extra request to 511's `/transit/stops` list (without `HOME`, no lookup is done) (unknown IDs are cached as null so they aren't refetched).
- `MAX_PER_STOP`: arrivals shown per card (default 3).
- `refreshFrequency`: 90000 ms (1.5 min). Each refresh is ONE request for the whole SF agency (no `stopCode`), ~2 MB, ~4 s; a shell step (`/usr/bin/python3`) filters it to the `WATCH` stops before the widget sees it. ~40 requests/hour. The ↻ button in the header refreshes everything (1 request).
- Position and size: the CSS in `className` (`top`, `right`, `width`).

## Gotchas learned so far

- **511 responses are gzip-compressed.** Without `--compressed`, curl output is binary garbage and the widget shows "Bad response". Keep the flag.
- **The JSON starts with a UTF-8 BOM.** `parse()` strips it before `JSON.parse`. Keep that.
- **Rate limit: about 60 requests/hour per token.** Each refresh is one whole-agency request regardless of the number of cards, so 90 s is about 40/hour. Lowering `refreshFrequency` or many manual refreshes can hit the limit (then responses are non-JSON errors).
- **No `backdrop-filter`.** A live blur made the glass visibly change opacity on every repaint, so the panel is a static tint on `::before`. Do not reintroduce it.
- **Python is embedded in a single-quoted shell string** (`FILTER`, `NEAR`): it must contain no single quotes, backticks or `${`.
- **Validate JSX without running Übersicht:** parse the file with Übersicht's bundled Babel (`/Applications/Übersicht.app/Contents/Resources/node_modules/@babel/core` with `babel-plugin-syntax-jsx`).
- **Terminal stops (e.g. Transit Center Bay B, 17914):** 511 lists both buses arriving to end their trip (inbound) and departures; only departures are shown. Buses are only linked to a trip once they sit in the bay, so later departures are untracked (`~`) by design.
- **Debug line:** on a bad response the widget shows the first 160 characters of the raw response under the error (the token is masked). Use it to tell token, rate-limit, and network problems apart.
- The 5R is a limited-stop route with restricted hours, so it won't appear outside its service times.

## Web version (`docs/index.html`)

Single static page, vanilla JS, same look as the widget. Stops are saved in localStorage (`muniStops`, `muniWalk`) and mirrored to the URL hash (`#s=1,2,3&w=1`); a saved list wins and the hash only seeds a browser with nothing saved (a Home Screen icon reopens its original URL, whose old hash must not override later changes); token only in localStorage (`muniKey`), prompted for if missing, `#key=` bootstrap supported. 1 stop uses `stopCode=`, 2+ use one whole-agency fetch. 511 sends `Access-Control-Allow-Origin: *` but doesn't expose RateLimit headers, so the request counter is local. CSP limits connections to api.511.org. Served from `/docs` for GitHub Pages. Walking time uses the phone's geolocation (high accuracy, shows an accuracy readout in suggestions), not `HOME`. "Suggest stops near me" (under +) uses the same geolocation plus a cached all-stops list (`muniStopList` in localStorage, 1 request once) and one whole-agency fetch to show lines/destinations per nearby stop, 10 at a time with a Show more button. It has the same markers, terminal handling and duplicate filter as the widget.

## Suggest stops near home (widget)

`NEAR`/`NEAR_CMD` in the jsx. Needs `HOME`. One whole-agency request plus a one-time all-stops download cached in `~/.muni-widget-stoplist.json`; python picks stops within 1200 m (up to 60), groups lines by destination, skips trips that end at the stop. Results (up to 60) live in state `near`, shown `PER_PAGE` (5) at a time with Prev/Next (a widget can't scroll), and the stop cards are hidden while suggestions are open; Add reuses `fetchNow([...watch, id])`. No geolocation: Übersicht has no reliable location access, so it uses `HOME`.

## Security notes

- Only digits are accepted as stop IDs (JS regex on add, `isdigit()` in python), since IDs are interpolated into a shell command.
- The command starts with `umask 077` so the stops/geo files are user-only.
- Übersicht widgets are unsandboxed shell; the repo copy has no real token or coordinates. The user's deployed copy in the widgets folder holds the real ones, so never copy project over it blindly.

## Install / deploy

1. Install Übersicht and put a real token in `API_KEY`.
2. Copy `muni-arrivals.jsx` into Übersicht's widgets folder (menu bar icon → "Open Widgets Folder"; it lives under `~/Library/Application Support/`). Übersicht only reads from there, so edits in this project folder do not take effect until the file is copied over.
3. Choose "Refresh All Widgets" after changes if it doesn't reload on its own.

## Ideas

- Show a "delayed" or "early" indicator per arrival (compare expected vs aimed time).
- Mark the bus that is at the stop now (`VehicleAtStop`), e.g. at a terminal.
- A tiny Cloudflare Worker (cron fetch, filtered per-stop responses) so clients don't each download 2 MB or hold a token; a static all-stops file would save the one-time stop-list request.

<img width="302" height="733" alt="Screenshot 2026-12-01 at 9 33 01 AM" src="https://github.com/user-attachments/assets/3953d9d9-44fa-4a51-ac37-fd9eff8f759a" />

# Muni Arrivals

A macOS desktop widget that shows live [SF Muni](https://www.sfmta.com/) arrival times for the stops you care about, in a smoky-glass card that sits on your desktop like the built-in Apple widgets.

- Live predictions from the free [511.org](https://511.org/open-data) real-time API
- Muni-red styling, with the official "worm" logo
- Add and remove stops right in the widget (a **+** button, no code editing), or let it suggest stops near your home
- Small markers for crowded buses (standing room only) and for times with no live bus data
- A **↻** button for refreshing on demand, plus an automatic refresh every 90 seconds
- Optional "≈ 4 min walk" line on each card, estimated from your home location
- Shows how many of your API requests are left this hour
- A phone version: the same interface as one static web page you can add to your iPhone Home Screen (see "Phone / web version")

It's a single file, `muni-arrivals.jsx`, that runs inside [Übersicht](https://tracesof.net/uebersicht/), a free app that puts widgets on the macOS desktop.

## Requirements

- A Mac (developed and tested on macOS 26)
- [Übersicht](https://tracesof.net/uebersicht/) (free)
- A free 511.org API token (below)
- `/usr/bin/python3`, which ships with Apple's Command Line Tools. If you've never installed them, macOS will offer to install them the first time the widget runs. You can also run `xcode-select --install` yourself.

## Setup

### 1. Get a 511 token

1. Go to <https://511.org/open-data/token> and request a token. It's free and arrives by email.
2. Keep it handy. Treat it like a password and don't post it anywhere public.

### 2. Install Übersicht

Download it from <https://tracesof.net/uebersicht/>, open it, and let it run. It lives in the menu bar. In its Preferences, turn on the option to launch Übersicht at login if you want the widget back after a restart.

### 3. Install the widget

1. Download the latest `muni-arrivals-….zip` from the [Releases page](https://github.com/jack7x7g/muni-widget/releases/latest) and unzip it. (You can also clone this repo.)
2. In Übersicht's menu bar icon, choose **Open Widgets Folder**. (It lives at `~/Library/Application Support/Übersicht/widgets/`.)
3. Copy `muni-arrivals.jsx` into that folder.

### 4. Add your token

Open the copy in the widgets folder in any text editor and change this line near the top:

```js
const API_KEY = "PASTE_YOUR_511_TOKEN_HERE";
```

Replace the placeholder with your token, keeping the quotes. Save the file. Übersicht reloads the widget on its own. If it doesn't, choose **Refresh All Widgets** from the menu bar icon.

> Edit the copy **in the widgets folder**. Übersicht only reads from there, so changes to the copy in your cloned repo have no effect until you copy the file over again.

You should now see the widget on the right side of your desktop, empty at first. Add your own stops with the **+** button (next section).

## Choosing your stops

### In the widget (easiest)

- Click **+** in the header, type a stop ID, and press Enter.
- Click the faint **×** on a card to remove it.

**Suggest stops near home:** with `HOME` set (see "Walking distance" below), tap **+** and then **📍 Suggest stops near home**. The widget lists the closest stops (within about 0.75 mile, up to 60), five per page with **‹ Prev** and **Next ›** buttons. Each one shows the lines and direction, the walking time, and an **Add** button. Stops with no buses right now are listed last. While you browse suggestions your stop cards are hidden, so the widget stays short (a widget can't scroll). Close the **+** box to bring them back. A search costs one request, plus one extra the first time to download 511's stop list (cached in `~/.muni-widget-stoplist.json`).

Your list is saved in `~/.muni-widget-stops` (stop IDs separated by spaces), so it survives restarts. Delete that file to go back to the defaults in the code (an empty list, unless you've filled in `WATCH`).

Cards for stops you add get their name, line numbers and direction from 511's data automatically.

### Finding a stop ID

- It's the number on the stop's sign and on the stop's page at [sfmta.com](https://www.sfmta.com/).
- **Each direction of travel has its own stop ID.** A bus going inbound and the same line going outbound stop at different IDs, even on the same corner. If you get "No predictions right now (check the stop ID)", you may have the wrong side of the street, or the line may not be running.
- You can also look stops up by name in 511's stop list: `https://api.511.org/transit/stops?api_key=YOUR_TOKEN&operator_id=SF&format=json`.

### Default stops in the code (optional)

The `WATCH` list near the top of the file is empty by default. Fill it in if you want stops to show before you've used the **+** button. Each entry looks like this:

```js
{ lines: ["38", "38R"], label: "38 / 38R Geary → Downtown", stop: "12345", where: "Example St & 1st Ave" },
```

`lines` filters which routes show for that stop, `label` and `where` are the text on the card.

## Walking distance (optional)

To show "≈ 4 min walk · 0.2 mi" under each stop, set your home location near the top of the file:

```js
const HOME = { lat: 37.7749, lon: -122.4194 };
```

Get the numbers by right-clicking your home in Google Maps or Apple Maps. Leave `HOME = null` to hide the line.

It's an estimate: straight-line distance, plus 30% for the street grid, at about 3 mph. It isn't a real walking route. Your location stays in the file on your Mac and is never sent anywhere. The widget gets each stop's coordinates from 511 once and saves them in `~/.muni-widget-geo.json`. That costs one extra request whenever you add a new stop.

## How to use it

- **↻** in the header refreshes everything right away. It uses one request.
- **+** adds a stop, **×** removes one.
- The footer shows when the data was last fetched and how many requests you have left this hour. This is 511's own count when it reports one, otherwise an estimate.
- **Markers on the times:**
  - A small **amber dot** after a time means that bus is standing room only.
  - A **~** before a time means 511 has no live bus tracking for it yet. That's normal for buses far off and for departures from a terminal. Treat it as an estimate.
  - A footer line explains the markers, and only appears when one is showing.
  - When a stop serves more than one line, each time also gets a small line tag (like `5R`). The widget remembers the lines it has seen at each stop, so a stop that serves both 5 and 5R keeps its tags on days when only one is running.
- Position and size are set in the CSS near the top of the file (`top`, `right`, `width`).

## API limits

511's free token allows about **60 requests per hour**. The widget is built around that:

- Each refresh is **one** request for the whole SF agency, not one per stop. A shell step trims the response (about 2 MB) down to just your stops. Adding more stops doesn't cost more requests.
- At the default 90-second refresh, the widget uses about 40 requests an hour, which leaves about 20 for manual ↻ clicks.
- If you lower `refreshFrequency` (in milliseconds) near the top of the file, keep the total under 60 an hour. If 511 starts rejecting requests, the widget shows a red note and keeps showing the last good times.

## Phone / web version

A hosted copy is at <https://jack7x7g.github.io/muni-widget/>. It works for anyone: you paste your own 511 token, and it's saved only in your browser. Or host your own copy (below).

`docs/index.html` is the same interface as a single static page: no server, all JavaScript in the browser. Host it anywhere that serves static files.

**Host it on GitHub Pages (free):** in your fork or copy of this repo, go to Settings → Pages, choose **Deploy from a branch**, pick `main` and the `/docs` folder, and save. The page appears at `https://YOUR-NAME.github.io/REPO-NAME/`.

**Set it up on an iPhone:**
1. Open the page in Safari. It asks for your 511 token. Paste it and tap Save. (You can also open `…/#key=YOUR_TOKEN` once; the page saves the token and removes it from the address bar.)
2. Tap **+**, enter a stop ID, and repeat for each stop, or use **Suggest stops near me**. The page saves your list in the browser's storage, so a refresh or relaunch keeps your changes. (It also mirrors the list into the address bar as `#s=12345,67890`. That address list only sets up a browser that has nothing saved yet, because a Home Screen icon always reopens the address it was added with.)
3. Tap Share → **Add to Home Screen**.
4. Open the icon once. A Home Screen app can have its own storage, so it may ask for the token again. Paste it once.

Other details:
- **Refresh:** it refreshes when you open it and every 90 seconds while it's on screen. Nothing runs in the background. The **↻** button refreshes on demand.
- **Requests:** one stop is a small request. With two or more stops, each refresh is one request for the whole agency, about 2 MB, so it can use a lot of mobile data. The count of requests left is an estimate kept on your phone, because browsers can't read 511's rate-limit headers.
- **Suggest stops near me:** tap **+**, then **📍 Suggest stops near me**. The page uses your phone's location to list the closest stops (within about 0.75 mile, 10 at a time with a **Show more** button) with the lines and direction at each, the walking time, and an **Add** button. It asks your phone for a precise location and shows how accurate it is. If that's rough, turn on Precise Location for Safari websites in Settings → Privacy & Security → Location Services. The first time it downloads 511's stop list (one request, then cached in your browser). Each search also costs one more request, about 2 MB. Stops with no buses right now are listed last.
- **📍 Walking time:** turn it on to see "≈ 4 min walk" from where you are now, using your phone's location. The location stays on your phone.
- **Token safety:** the token is never in the page's code, only in your browser's storage on each device, and it's sent only to `api.511.org`. The page has a content security policy that blocks any other network connection. Don't put your token in a link you share.

## Troubleshooting

| What you see | What it means |
|---|---|
| "Add your 511.org token" | The token placeholder is still in the file. See step 4. |
| "Couldn't load" or "Bad response" with some text underneath | Look at the text. A message about an invalid key means a wrong token. Anything about a rate limit means you've used up your requests; wait a while. |
| Nothing shows at all | Open Übersicht's menu → **Debug → Show Debug Console** and look for the error. |
| A stop says "No predictions right now" | The line may not be running, or you may have the wrong direction's stop ID. |
| The 5R never appears | It only runs during limited hours. |
| Typing in the **+** box does nothing | Übersicht widgets sometimes don't get keyboard focus. Write the IDs to the file instead: `echo "12345 67890" > ~/.muni-widget-stops`, then click ↻. |

## Security and privacy

Übersicht widgets are not sandboxed. A widget can run any shell command as you, so only install widgets you've read, the same as any script you download. This one is a single file you can read in a few minutes. What it does:

- Runs `curl` against `api.511.org` over HTTPS, and `/usr/bin/python3` to trim the response. It contacts nothing else.
- Sends your 511 token to 511 only. 511 requires it in the URL, so it's briefly visible in `ps` while a request runs. It's free and read-only, and you can request a new one.
- Reads and writes only `~/.muni-widget-stops`, `~/.muni-widget-geo.json`, `~/.muni-widget-stoplist.json` and temp files. The files are created readable by you only.
- Accepts only digits as a stop ID, so typing into the **+** box can't run commands.
- Stores your home location (if you set `HOME`) only in the widget file on your Mac.

Never commit your token or home coordinates. Keep a private copy of the file with your real values, and a clean one for sharing.

## Good to know

- **Files the widget creates:** `~/.muni-widget-stops` (your stop list), `~/.muni-widget-geo.json` (cached stop locations) and `~/.muni-widget-stoplist.json` (all Muni stops, for the nearby search). Temporary downloads go in your system temp folder and are deleted right after each refresh.
- **No blur on the glass.** The panel is a fixed dark smoky tint, not a live blur of your wallpaper. A real blur made the background visibly change brightness every time the numbers updated, so it was removed.
- **Predictions are 511's.** Times come from 511's real-time feed and aren't adjusted. The widget only filters out two things: trips that end at that stop (you can't board them), and an untracked time that is probably a duplicate of a tracked bus on the same line within 2 minutes. At a terminal, where untracked estimates are normal, nothing is hidden.

## License

The code is released under the [PolyForm Noncommercial License 1.0.0](LICENSE). In plain terms: you can use it, change it and share it for personal, hobby, research, educational and other noncommercial purposes, as long as you keep the license and the `Required Notice` line. You can't sell it or use it for commercial purposes. The license text is the binding part; this summary isn't.

A few early versions published in late November 2026 were released under the MIT license. Anyone who already has those copies keeps the rights that came with them. All current and later versions are under the license above.

The license does not cover the Muni logo or 511's data, which belong to their owners (see below).

## Credits and notes

- Arrival data: [511.org](https://511.org/open-data) real-time feed (SFMTA).
- The Muni "worm" logo is from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Muni_worm_logo.svg) and belongs to SFMTA. This is an unofficial personal project and isn't affiliated with or endorsed by SFMTA or 511.
- Built with [Übersicht](https://tracesof.net/uebersicht/).

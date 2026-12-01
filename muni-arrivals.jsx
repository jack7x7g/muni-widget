import { run } from "uebersicht";

// MUNI arrivals — Übersicht widget
// Required Notice: Copyright (c) 2026 Jack Harper
// License: PolyForm Noncommercial 1.0.0 (see LICENSE). Noncommercial use only.
// Data: 511.org real-time StopMonitoring API (free token: https://511.org/open-data/token)
// One request fetches the whole SF agency; we pick out the stops below.

// ====== SETTINGS ======
const API_KEY = "PASTE_YOUR_511_TOKEN_HERE";   // free token: https://511.org/open-data/token

// Default stops (used until you add/remove stops with the + button; after that the list
// lives in ~/.muni-widget-stops). Leave empty to start blank and add stops with + in the widget.
// Inbound/outbound stops have different IDs. `label`/`lines`/`where` are optional here;
// stops you add in the widget get them from 511's data. Example entry:
//   { lines: ["38", "38R"], label: "38 / 38R Geary → Downtown", stop: "12345", where: "Example St & 1st Ave" },
const WATCH = [];

// Optional: your home, for the "≈ N min walk" line on each card. Leave as null to hide it.
// Example: const HOME = { lat: 37.7749, lon: -122.4194 };   (right-click your house in a maps app to get these)
const HOME = null;
const MAX_PER_STOP = 3;           // arrivals to show per card
// 511's free token allows ~60 requests/hour. Each refresh is ONE request (whole agency),
// so 90s = 40 requests/hour, leaving ~20 for manual refreshes.
export const refreshFrequency = 90000;
// ======================

// Muni "worm" logo (Wikimedia Commons: Muni_worm_logo.svg), embedded as a data URI.
const LOGO = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+CjxzdmcKICAgeG1sbnM6ZGM9Imh0dHA6Ly9wdXJsLm9yZy9kYy9lbGVtZW50cy8xLjEvIgogICB4bWxuczpjYz0iaHR0cDovL2NyZWF0aXZlY29tbW9ucy5vcmcvbnMjIgogICB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiCiAgIHhtbG5zOnN2Zz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciCiAgIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIKICAgeG1sbnM6c29kaXBvZGk9Imh0dHA6Ly9zb2RpcG9kaS5zb3VyY2Vmb3JnZS5uZXQvRFREL3NvZGlwb2RpLTAuZHRkIgogICB4bWxuczppbmtzY2FwZT0iaHR0cDovL3d3dy5pbmtzY2FwZS5vcmcvbmFtZXNwYWNlcy9pbmtzY2FwZSIKICAgd2lkdGg9IjQ1MCIKICAgaGVpZ2h0PSIyNDIuMzgwODQiCiAgIHZpZXdCb3g9IjAgMCA0NTAgMjQyLjM4MDgzIgogICB2ZXJzaW9uPSIxLjIiCiAgIGlkPSJzdmcxMDk2NDUiCiAgIHNvZGlwb2RpOmRvY25hbWU9Ik11bmkgd29ybSBsb2dvLnN2ZyIKICAgaW5rc2NhcGU6dmVyc2lvbj0iMC45Mi4zICgyNDA1NTQ2LCAyMDE4LTAzLTExKSI+CiAgCiAgCiAgPGRlZnMKICAgICBpZD0iZGVmczEwNzkyIiAvPgogIDxnCiAgICAgaWQ9ImcxNjI3OTkiPgogICAgPHBhdGgKICAgICAgIGlua3NjYXBlOmNvbm5lY3Rvci1jdXJ2YXR1cmU9IjAiCiAgICAgICBpZD0icGF0aDEwMjY1MCIKICAgICAgIGQ9Ik0gMTg2LjU4MTY5LDE3NS4xMzA0MyBWIDg2LjU5ODAwNyBjIDAsMCAwLC0yNi44NDQ3NTQgLTI3LjAxMTc5LC0yNi44NDQ3NTQgLTI2Ljg0NDkxLDAgLTI2Ljg0NDkxLDI2Ljg0NDc1NCAtMjYuODQ0OTEsMjYuODQ0NzU0IHYgNjkuMjYyMTIzIGMgMCwwIDAsMTkuMjcwMyAtMTkuMjc2MjUsMTkuMjcwMyAtMTkuMjI4NDYyLDAgLTE5LjIyODQ2MiwtMTkuMjcwMyAtMTkuMjI4NDYyLC0xOS4yNzAzIFYgODYuNTk4MDA3IGMgMCwwIDAsLTI2Ljg0NDc1NCAtMjYuODkyNTQ1LC0yNi44NDQ3NTQgLTI2LjkyODI3MiwwIC0yNi45MjgyNzIsMjYuODQ0NzU0IC0yNi45MjgyNzIsMjYuODQ0NzU0IFYgMjEzLjM0MjkgSCAyNC45OTk5ODkgViA2Ny4zNjk1NDcgYyAwLDAgMCwtNDIuMzY5NTggNDIuMzI3NzQ0LC00Mi4zNjk1OCA0Mi4zMzM4NDcsMCA0Mi4zMzM4NDcsNDIuMzY5NTggNDIuMzMzODQ3LDQyLjM2OTU4IGwgMC4xNjY4OSw3My42Njk2MzMgYyAwLDAgLTAuMTY2ODksMy4zMzM5OSAzLjYyMDI3LDMuMzMzOTkgNC4wMzc4NiwwIDMuOTEyNSwtMy44NzA4MyAzLjkxMjUsLTMuODcwODMgViA2Ny4zNjk1NDcgYyAwLDAgMCwtNDIuMzY5NTggNDIuMjA4NjYsLTQyLjM2OTU4IDQyLjQxMTI2LDAgNDIuMzMzNyw0Mi4zNjk1OCA0Mi4zMzM3LDQyLjM2OTU4IGwgMC4wNzc5LDg4LjQ5MDU4MyBjIDAsMCAtMS4yNDY1LDI2Ljk3MDExIDI2Ljg5MjU1LDI2Ljk3MDExIDI4LjE3NDc4LDAgMjYuODg2NTksLTI2Ljk3MDExIDI2Ljg4NjU5LC0yNi45NzAxMSBsIDAuMDM1MSwtODguNDkwNTgzIGMgMCwwIDAsLTQyLjM2OTU4IDQyLjI1NjI4LC00Mi4zNjk1OCA0Mi4yODYwNywwIDQyLjI4NjA3LDQyLjM2OTU4IDQyLjI4NjA3LDQyLjM2OTU4IGwgMC4xMjUyLDczLjEzMjc5MyBjIDAsMCAtMC4xMjUyLDMuODcwODMgMy43NDU2MiwzLjg3MDgzIDMuODI4OTksMCAzLjgyODk5LC0zLjg3MDgzIDMuODI4OTksLTMuODcwODMgViAyOC42NjE5MjEgaCAxNS40MDU0MyBWIDE1NS44NjAxMyBjIDAsMCAwLDE5LjI3MDMgLTE5LjIzNDQyLDE5LjI3MDMgLTE5LjI3MDMsMCAtMTkuMjcwMywtMTkuMjcwMyAtMTkuMjcwMywtMTkuMjcwMyBWIDg2LjU5ODAwNyBjIDAsMCAwLC0yNi44NDQ3NTQgLTI2Ljg4NjU5LC0yNi44NDQ3NTQgLTI2Ljg1MDcxLDAgLTI2Ljg1MDcxLDI2Ljg0NDc1NCAtMjYuODUwNzEsMjYuODQ0NzU0IHYgODguNTMyNDIzIGMgMCwwIDAsNDIuMjUwMzMgLTQyLjMyNzg5LDQyLjI1MDMzIC00Mi4yOTIwMiwwIC00Mi4yOTIwMiwtNDIuMjUwMzMgLTQyLjI5MjAyLC00Mi4yNTAzMyIKICAgICAgIHN0eWxlPSJjbGlwLXJ1bGU6bm9uemVybztmaWxsOiNjYzM4NDc7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmU7c3Ryb2tlLXdpZHRoOjEuNTI2ODMxNzUiIC8+CiAgICA8cGF0aAogICAgICAgc3R5bGU9ImZpbGw6I2NmMjY0NTtmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybztzdHJva2U6bm9uZTtzdHJva2Utd2lkdGg6MS41MjY4MzE3NSIKICAgICAgIGQ9Im0gMzk0LjI4NDQ0LDI4LjY2MTk2OCBoIDMwLjcxNTYgViAyMTMuMzQyOTggaCAtMzAuNzE1NiB6IG0gMCwwIgogICAgICAgaWQ9InBhdGgxMDI2NTQiCiAgICAgICBpbmtzY2FwZTpjb25uZWN0b3ItY3VydmF0dXJlPSIwIiAvPgogICAgPHBhdGgKICAgICAgIHN0eWxlPSJmaWxsOiNjYzM4NDc7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmU7c3Ryb2tlLXdpZHRoOjEuNTI2ODMxNzUiCiAgICAgICBkPSJtIDcxLjIwNDU4MywxNzUuMTMwNTEgLTAuMDQxMzMsLTczLjA5MTE0IGMgMCwwIDAsLTMuODcwNzk2IC0zLjgzNSwtMy44NzA3OTYgLTMuODY0NjY3LDAgLTMuODY0NjY3LDMuODcwNzk2IC0zLjg2NDY2NywzLjg3MDc5NiBWIDIxMy4zNDI5OCBIIDQ4LjEwNTc4NCBWIDg2LjU5ODEwNCBjIDAsMCAwLC0xOS4yMjg0NjcgMTkuMjIyNDY2LC0xOS4yMjg0NjcgMTkuMjM0NjAzLDAgMTkuMjM0NjAzLDE5LjIyODQ2NyAxOS4yMzQ2MDMsMTkuMjI4NDY3IHYgNjkuMjYyMTQ2IGMgMCwwIDAsMjYuOTcwMDYgMjYuODg2Mzk3LDI2Ljk3MDA2IDI2Ljk3NjA3LDAgMjYuOTc2MDcsLTI2Ljk3MDA2IDI2Ljk3NjA3LC0yNi45NzAwNiBWIDg2LjU5ODEwNCBjIDAsMCAtMC4zMzk4NywtMTkuMjI4NDY3IDE5LjE0NTEzLC0xOS4yMjg0NjcgMTkuMzEyLDAgMTkuMzEyLDE5LjIyODQ2NyAxOS4zMTIsMTkuMjI4NDY3IFYgMjEzLjM0Mjk4IGggLTE1LjM1NzggViAxMDIuMDM5MzcgYyAwLDAgMCwtMy44NzA3OTYgLTMuOTU0MiwtMy44NzA3OTYgLTMuNzQ1NiwwIC0zLjc0NTYsMy44NzA3OTYgLTMuNzQ1NiwzLjg3MDc5NiB2IDczLjA5MTE0IGMgMCwwIC0wLjUwMSw0Mi4yNTAzMyAtNDIuMzc1Niw0Mi4yNTAzMyAtNDEuODc0NCwwIC00Mi4yNDQyLC00Mi4yNTAzMyAtNDIuMjQ0MiwtNDIuMjUwMzMiCiAgICAgICBpZD0icGF0aDEwMjY1NiIKICAgICAgIGlua3NjYXBlOmNvbm5lY3Rvci1jdXJ2YXR1cmU9IjAiIC8+CiAgICA8cGF0aAogICAgICAgc3R5bGU9ImZpbGw6I2NjMzg0NztmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybztzdHJva2U6bm9uZTtzdHJva2Utd2lkdGg6MS41MjY4MzE3NSIKICAgICAgIGQ9Ik0gMjA5LjYzOTE4LDE1Ni4wMzMxOCBWIDI4LjY2MTk2OCBoIDE1LjQwNTYgViAxNDAuNTAyNDUgYyAwLDAgLTAuMzc1NzMsMy44NzA4IDMuODI5LDMuODcwOCA0LjI0MDQ3LDAgMy44MjksLTMuODcwOCAzLjgyOSwtMy44NzA4IFYgMjguNjYxOTY4IGggMTUuMzkzNDcgViAxNTUuODYwMjUgYyAwLDAgMS41ODY1MywxOS4yNzAyNiAtMTkuMjIyNDcsMTkuMjcwMjYgLTIwLjc3MzMzLDAgLTE5LjIzNDYsLTE5LjA5NzMzIC0xOS4yMzQ2LC0xOS4wOTczMyIKICAgICAgIGlkPSJwYXRoMTAyNjU4IgogICAgICAgaW5rc2NhcGU6Y29ubmVjdG9yLWN1cnZhdHVyZT0iMCIgLz4KICAgIDxwYXRoCiAgICAgICBzdHlsZT0iZmlsbDojY2MzODQ3O2ZpbGwtb3BhY2l0eToxO2ZpbGwtcnVsZTpub256ZXJvO3N0cm9rZTpub25lO3N0cm9rZS13aWR0aDoxLjUyNjgzMTc1IgogICAgICAgZD0ibSAzMDIuMDA2NTgsMTgyLjgzMDMxIHYgLTgwLjc5MDk0IGMgMCwwIDAsLTMuODcwNzk2IC0zLjk1NDIsLTMuODcwNzk2IC0zLjc1MTQsMCAtMy43NTE0LDMuODcwNzk2IC0zLjc1MTQsMy44NzA3OTYgViAyMTMuMzQyOTggSCAyNzguOTAxMzEgViA4Ni41OTgxMDQgYyAwLDAgLTAuMzY5OCwtMTkuMjI4NDY3IDE5LjE1MTA3LC0xOS4yMjg0NjcgMTkuMjI4NDYsMCAxOS4yMjg0NiwxOS4yMjg0NjcgMTkuMjI4NDYsMTkuMjI4NDY3IHYgNjkuMjYyMTQ2IGMgMCwwIDAsMjYuOTcwMDYgMjYuOTI4NCwyNi45NzAwNiAyNi45MjgyNywwIDI2LjkyODI3LC0yNi45NzAwNiAyNi45MjgyNywtMjYuOTcwMDYgViAyOC42NjE5NjggaCAxNS4zOTk1MyBWIDE4Mi44MzAzMSBjIDAsMCAwLDM0LjU1MDUzIC00Mi4zMjc4LDM0LjU1MDUzIC00Mi4yMDI2NiwwIC00Mi4yMDI2NiwtMzQuNTUwNTMgLTQyLjIwMjY2LC0zNC41NTA1MyIKICAgICAgIGlkPSJwYXRoMTAyNjYwIgogICAgICAgaW5rc2NhcGU6Y29ubmVjdG9yLWN1cnZhdHVyZT0iMCIgLz4KICA8L2c+Cjwvc3ZnPgo=";

const GEO_URL = `https://api.511.org/transit/stops?api_key=${API_KEY}&operator_id=SF&format=json`;
const API_URL = `https://api.511.org/transit/StopMonitoring?api_key=${API_KEY}&agency=SF&format=json`;
const STOPS_FILE = "$HOME/.muni-widget-stops";   // space-separated stop IDs; missing = use WATCH defaults
const DEFAULT_IDS = WATCH.map((w) => w.stop);
const META = {};
WATCH.forEach((w) => { META[w.stop] = w; });

// The full response is ~2 MB, so filter it down to our stops in the shell before
// handing it to the widget. Prints {"ok":1,"watch":[ids],"stops":{stop:{name,v:[{line,t}]}},"rl":{...}} or {"ok":0,"err":"...","rl":{...}}.
// "rl" comes from 511's RateLimit-Limit / RateLimit-Remaining response headers.
const FILTER = `
import sys, json, os, subprocess
raw = ""
rl = {}
try:
    for line in open(sys.argv[2], errors="replace"):
        k, _, val = line.partition(":")
        if k.strip().lower() in ("ratelimit-limit", "ratelimit-remaining"):
            rl[k.strip().lower().split("-")[1]] = int(val.strip())
except Exception:
    pass
try:
    raw = open(sys.argv[1], encoding="utf-8-sig", errors="replace").read()
    d = json.loads(raw)["ServiceDelivery"]["StopMonitoringDelivery"]
    d = d[0] if isinstance(d, list) else d
    v = d.get("MonitoredStopVisit", [])
    v = v if isinstance(v, list) else [v]
    # Stop coordinates: cached in ~/.muni-widget-geo.json. Stops not cached yet are looked up
    # once from the 511 stop list (1 extra request, only when a new stop is added).
    gp = os.path.expanduser("~/.muni-widget-geo.json")
    geo = {}
    try:
        geo = json.load(open(gp))
    except Exception:
        pass
    order = []
    for a in sys.argv[3:]:
        if a.isdigit() and a not in order:
            order.append(a)
    want = set(order)
    missing = [s for s in order if s not in geo]
    if missing and os.environ.get("GEO_URL"):
        try:
            subprocess.run(["/usr/bin/curl", "-s", "--compressed", "-m", "40", os.environ["GEO_URL"], "-o", gp + ".dl"], timeout=60)
            pts = json.load(open(gp + ".dl", encoding="utf-8-sig"))["Contents"]["dataObjects"]["ScheduledStopPoint"]
            for p in pts:
                if p["id"] in missing:
                    geo[p["id"]] = [float(p["Location"]["Latitude"]), float(p["Location"]["Longitude"])]
            for s in missing:
                geo.setdefault(s, None)
            json.dump(geo, open(gp, "w"))
        except Exception:
            pass
        try:
            os.remove(gp + ".dl")
        except Exception:
            pass
    out = {s: {"name": None, "v": [], "geo": geo.get(s)} for s in order}
    for x in v:
        j = x["MonitoredVehicleJourney"]
        c = j.get("MonitoredCall", {})
        s = c.get("StopPointRef")
        # Skip trips that end at this stop (you cannot board them), e.g. buses arriving at a terminal.
        if s in want and not (j.get("DestinationName") and j.get("DestinationName") == c.get("StopPointName")):
            out[s]["name"] = c.get("StopPointName") or out[s]["name"]
            out[s]["v"].append({"line": j.get("LineRef"), "n": j.get("PublishedLineName"), "d": j.get("DirectionRef"), "occ": j.get("Occupancy"), "trk": 1 if j.get("VehicleRef") else 0, "term": 1 if j.get("OriginName") == c.get("StopPointName") else 0, "t": c.get("ExpectedArrivalTime") or c.get("ExpectedDepartureTime") or c.get("AimedArrivalTime") or c.get("AimedDepartureTime")})
    print(json.dumps({"ok": 1, "watch": order, "stops": out, "rl": rl}))
except Exception as e:
    print(json.dumps({"ok": 0, "err": type(e).__name__ + ": " + str(e)[:60] + " | " + raw[:70], "rl": rl}))
`;
const CMD =
  // Unique temp files per run, so a manual refresh overlapping the timer can't corrupt the download.
  `umask 077 ; T=$(mktemp -t muni) ; H=$(mktemp -t muni) ; ` +
  `/usr/bin/curl -s --compressed -m 30 "${API_URL}" -D "$H" -o "$T" ; ` +
  `S=$(cat "${STOPS_FILE}" 2>/dev/null || echo "${DEFAULT_IDS.join(" ")}") ; ` +
  // Stop coordinates are only looked up (1 extra request per new stop) when HOME is set, for the walking line.
  (HOME ? `GEO_URL="${GEO_URL}" ` : "") + `/usr/bin/python3 -I -c '${FILTER}' "$T" "$H" $S ; rm -f "$T" "$H"`;
export const command = CMD;

// "Suggest stops near home": 1 whole-agency request, plus a one-time stop-list download (cached in ~/.muni-widget-stoplist.json).
const NEAR = `
import sys, json, os, subprocess, math
rl = {}
try:
    for line in open(sys.argv[2], errors="replace"):
        k, _, val = line.partition(":")
        if k.strip().lower() in ("ratelimit-limit", "ratelimit-remaining"):
            rl[k.strip().lower().split("-")[1]] = int(val.strip())
except Exception:
    pass
raw = ""
try:
    lat0 = float(os.environ["HOME_LAT"])
    lon0 = float(os.environ["HOME_LON"])
    # All SF stops, fetched once (1 request) and cached in ~/.muni-widget-stoplist.json
    lp = os.path.expanduser("~/.muni-widget-stoplist.json")
    extra = 0
    lst = None
    try:
        lst = json.load(open(lp))
    except Exception:
        pass
    if not lst:
        subprocess.run(["/usr/bin/curl", "-s", "--compressed", "-m", "40", os.environ["GEO_URL"], "-o", lp + ".dl"], timeout=60)
        pts = json.load(open(lp + ".dl", encoding="utf-8-sig"))["Contents"]["dataObjects"]["ScheduledStopPoint"]
        lst = [[str(p["id"]), str(p.get("Name", "")), round(float(p["Location"]["Latitude"]), 5), round(float(p["Location"]["Longitude"]), 5)] for p in pts]
        json.dump(lst, open(lp, "w"))
        os.remove(lp + ".dl")
        extra = 1
    def dist(a, b, c, d):
        r = math.pi / 180
        x = math.sin((c - a) * r / 2) ** 2 + math.cos(a * r) * math.cos(c * r) * math.sin((d - b) * r / 2) ** 2
        return 2 * 6371000 * math.asin(math.sqrt(x))
    cand = []
    for s in lst:
        if str(s[0]).isdigit():
            m = dist(lat0, lon0, s[2], s[3])
            if m <= 1200:
                cand.append({"id": s[0], "name": s[1], "m": round(m), "svc": {}})
    cand.sort(key=lambda r: r["m"])
    cand = cand[:60]
    if not cand:
        print(json.dumps({"ok": 0, "err": "No Muni stops within about 0.75 mile of HOME.", "rl": rl}))
        sys.exit(0)
    want = {r["id"]: r for r in cand}
    raw = open(sys.argv[1], encoding="utf-8-sig", errors="replace").read()
    d = json.loads(raw)["ServiceDelivery"]["StopMonitoringDelivery"]
    d = d[0] if isinstance(d, list) else d
    v = d.get("MonitoredStopVisit", [])
    v = v if isinstance(v, list) else [v]
    for x in v:
        j = x["MonitoredVehicleJourney"]
        c = j.get("MonitoredCall", {})
        r = want.get(c.get("StopPointRef"))
        if not r or not j.get("LineRef"):
            continue
        # Skip trips that end at this stop (you cannot board them).
        if j.get("DestinationName") and j.get("DestinationName") == c.get("StopPointName"):
            continue
        dest = j.get("DestinationName") or j.get("DirectionRef") or ""
        lines = r["svc"].setdefault(dest, [])
        if j["LineRef"] not in lines:
            lines.append(j["LineRef"])
    served = [r for r in cand if r["svc"]]
    idle = [r for r in cand if not r["svc"]]
    out = served + idle
    print(json.dumps({"ok": 1, "items": out, "extra": extra, "rl": rl}))
except Exception as e:
    print(json.dumps({"ok": 0, "err": type(e).__name__ + ": " + str(e)[:60] + " | " + raw[:70], "rl": rl}))
`;
const NEAR_CMD = HOME
  ? `umask 077 ; T=$(mktemp -t muni) ; H=$(mktemp -t muni) ; ` +
    `/usr/bin/curl -s --compressed -m 30 "${API_URL}" -D "$H" -o "$T" ; ` +
    `HOME_LAT=${Number(HOME.lat)} HOME_LON=${Number(HOME.lon)} GEO_URL="${GEO_URL}" /usr/bin/python3 -I -c '${NEAR}' "$T" "$H" ; rm -f "$T" "$H"`
  : null;

// Rolling log of request times (kept in localStorage so it survives widget reloads).
const LIMIT = 60, HOUR = 3600000;
const recent = (list) => (list || []).filter((t) => Date.now() - t < HOUR);
const loadReqs = () => {
  try { return recent(JSON.parse(localStorage.getItem("muniReqs") || "[]")); } catch (e) { return []; }
};
const addReqs = (list, n) => {
  const out = recent(list);
  for (let i = 0; i < n; i++) out.push(Date.now());
  try { localStorage.setItem("muniReqs", JSON.stringify(out)); } catch (e) {}
  return out;
};

export const initialState = { watch: DEFAULT_IDS, adding: false, rl: null, data: null, ts: 0, loading: false, error: null, near: null, reqs: loadReqs() };

const parseOutput = (out) => {
  try { return JSON.parse((out || "").trim()); } catch (e) { return { ok: 0, err: (out || "(empty — curl/python returned nothing)").slice(0, 160) }; }
};

// Merge a fetch result into state: keep the last good data if this fetch failed.
const apply = (prev, out) => {
  const r = parseOutput(out);
  prev = { ...prev, rl: r.rl && r.rl.remaining !== undefined ? r.rl : prev.rl };
  if (r.ok) return { ...prev, watch: r.watch, data: r.stops, ts: Date.now(), loading: false, error: null };
  return { ...prev, loading: false, error: r.err || "Bad response" };
};

export const updateState = (event, prev) => {
  prev = { watch: DEFAULT_IDS, adding: false, rl: null, data: null, ts: 0, loading: false, error: null, near: null, reqs: [], ...prev };
  if (event.type === "SET_ADDING") return { ...prev, adding: event.value };
  if (event.type === "LOADING") return { ...prev, loading: true, reqs: addReqs(prev.reqs, 1) };
  if (event.type === "RESULT") return apply(prev, event.output);
  if (event.type === "NEAR_START") return { ...prev, near: { busy: true, msg: "Looking up stops near home…", err: false, items: null, page: 0 }, reqs: addReqs(prev.reqs, 1) };
  if (event.type === "NEAR_PAGE" && prev.near && prev.near.items) {
    const last = Math.max(0, Math.ceil(prev.near.items.length / PER_PAGE) - 1);
    return { ...prev, near: { ...prev.near, page: Math.min(last, Math.max(0, (prev.near.page || 0) + event.delta)) } };
  }
  if (event.type === "NEAR_RESULT") {
    const r = parseOutput(event.output);
    const rl = r.rl && r.rl.remaining !== undefined ? r.rl : prev.rl;
    if (r.ok) return { ...prev, rl, reqs: r.extra ? addReqs(prev.reqs, r.extra) : prev.reqs, near: { busy: false, msg: "", err: false, items: r.items, page: 0 } };
    return { ...prev, rl, near: { busy: false, msg: r.err || "Bad response", err: true, items: null } };
  }
  if (event.error && !event.output) return { ...prev, error: String(event.error) };
  if (event.output) return { ...apply(prev, event.output), reqs: addReqs(prev.reqs, 1) };
  return prev;
};

const minsUntil = (iso) => Math.round((new Date(iso).getTime() - Date.now()) / 60000);

export const className = `
  top: 40px;
  right: 140px;
  width: 300px;
  box-sizing: border-box;
  padding: 16px 16px;
  color: rgba(255,255,255,0.96);
  font-family: -apple-system, "SF Pro Text", "SF Pro Display", Helvetica, sans-serif;
  -webkit-font-smoothing: antialiased;

  /* Smoky glass: a plain static tint on its own layer (::before). No backdrop-filter blur on
     purpose: WebKit re-renders the blur whenever content repaints, which made the glass
     visibly change opacity on every refresh. */
  &::before {
    content: "";
    position: absolute;
    top: 0; right: 0; bottom: 0; left: 0;
    z-index: 0;
    pointer-events: none;
    background:
      linear-gradient(145deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.05) 40%, rgba(255,255,255,0.02) 100%),
      rgba(26, 28, 38, 0.62);
    border-radius: 26px;
    border: 0.5px solid rgba(255,255,255,0.28);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.38),
      inset 0 -1px 0 rgba(255,255,255,0.06),
      inset 0 0 18px rgba(255,255,255,0.05),
      0 12px 40px rgba(0,0,0,0.35),
      0 2px 8px rgba(0,0,0,0.18);
  }
  > * { position: relative; z-index: 1; }

  .title { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; margin-bottom: 12px; }
  .title .logo { height: 22px; width: auto; filter: drop-shadow(0 1px 3px rgba(0,0,0,0.35)); }
  .title .sub { opacity: .55; font-weight: 600; }
  .block { padding-bottom: 14px; margin-bottom: 14px; border-bottom: 0.5px solid rgba(255,255,255,0.14); }
  .block:last-of-type { border-bottom: none; padding-bottom: 0; margin-bottom: 0; }
  .head { display: flex; align-items: center; gap: 8px; }
  .badge { flex: none; min-width: 26px; box-sizing: border-box; text-align: center; font-size: 12px; font-weight: 800; color: #fff; background: #E31837; padding: 3px 7px; border-radius: 8px; box-shadow: 0 1px 4px rgba(227,24,55,0.4), inset 0 0.5px 0 rgba(255,255,255,0.35); }
  .refresh { margin-left: auto; flex: none; width: 24px; height: 24px; line-height: 22px; text-align: center; font-size: 14px; border-radius: 50%; cursor: pointer; user-select: none; -webkit-user-select: none; background: rgba(255,255,255,0.12); box-shadow: inset 0 0.5px 0 rgba(255,255,255,0.3); color: rgba(255,255,255,0.8); }
  .remove { flex: none; margin-left: auto; font-size: 15px; line-height: 1; cursor: pointer; user-select: none; -webkit-user-select: none; opacity: .3; padding: 0 2px; }
  .title .refresh + .refresh { margin-left: 6px; }
  .addrow { display: flex; gap: 6px; margin-bottom: 12px; }
  .addrow input { flex: 1; min-width: 0; box-sizing: border-box; font: inherit; font-size: 13px; color: #fff; padding: 5px 10px; border-radius: 10px; border: 0.5px solid rgba(255,255,255,0.25); background: rgba(255,255,255,0.1); outline: none; }
  .addrow input::placeholder { color: rgba(255,255,255,0.45); }
  .addrow button { font: inherit; font-size: 12px; font-weight: 600; color: #fff; padding: 5px 12px; border-radius: 10px; border: none; cursor: pointer; background: #E31837; }
  .stale { font-size: 11px; color: #ff9b9b; margin-bottom: 10px; }
  .label { font-size: 14px; font-weight: 600; letter-spacing: -0.1px; }
  .where .walk { display: block; }
  .where { font-size: 11px; opacity: .55; margin: 1px 0 6px; }
  .times { display: flex; gap: 6px; align-items: baseline; flex-wrap: wrap; row-gap: 2px; }
  .times > span { white-space: nowrap; }   /* keep number, unit, dot and line tag together; wrap whole items instead of clipping */
  .big { color: #fff; text-shadow: 0 0 18px rgba(227,24,55,0.55); font-size: 32px; font-weight: 600; letter-spacing: -1px; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .unit { font-size: 12px; font-weight: 600; color: #ff6b82; opacity: .9; margin-left: 1px; margin-right: 2px; }
  .small { font-size: 18px; font-weight: 500; opacity: .72; font-variant-numeric: tabular-nums; }
  .tag { font-size: 10px; font-weight: 700; padding: 2px 5px; margin-left: 0; border-radius: 999px; background: rgba(227,24,55,0.85); color: #fff; box-shadow: inset 0 0.5px 0 rgba(255,255,255,0.35); vertical-align: middle; }
  .none { font-size: 13px; opacity: .55; }
  .err { font-size: 12px; color: #ff9b9b; }
  .dbg { font-size: 10px; opacity: .6; font-family: Menlo, monospace; word-break: break-all; margin-top: 2px; }
  .foot + .foot { margin-top: 2px; }
  .quota.low { color: #ff6b82; opacity: .9; }
  .foot { font-size: 10px; opacity: .4; margin-top: 12px; }
  .tilde { font-size: 14px; font-weight: 500; opacity: .6; }
  .crowd { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #ffb84d; margin: 0 3px 2px 0; vertical-align: middle; }
  .nearbox { margin: -4px 0 12px; }
  .nearlink { font-size: 12px; font-weight: 600; color: #ff6b82; cursor: pointer; user-select: none; -webkit-user-select: none; }
  .nmsg { font-size: 11px; opacity: .7; margin: 4px 0; }
  .nmsg.err { color: #ff9b9b; opacity: 1; }
  .nrow { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-top: 0.5px solid rgba(255,255,255,0.14); margin-top: 6px; }
  .ninfo { flex: 1; min-width: 0; }
  .nname { font-size: 13px; font-weight: 600; }
  .nsub { font-size: 10px; opacity: .55; margin: 1px 0 2px; }
  .nsvc { font-size: 11px; opacity: .85; }
  .nsvc b { color: #ff6b82; font-weight: 700; }
  .nadd { flex: none; font-size: 11px; font-weight: 600; color: #fff; padding: 4px 10px; border-radius: 9px; cursor: pointer; user-select: none; -webkit-user-select: none; background: #E31837; }
  .nadd.done { background: rgba(255,255,255,0.12); color: rgba(255,255,255,0.6); cursor: default; }
  .pager { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
  .pgnum { font-size: 11px; opacity: .6; }
  .nearlink.off { opacity: .3; cursor: default; }
  .nnote { font-size: 10px; opacity: .4; margin-top: 4px; }
`;

// Auto-titles for stops added in the widget, built from 511's data.
const DIRS = { IB: "Inbound", OB: "Outbound", N: "Northbound", S: "Southbound", E: "Eastbound", W: "Westbound" };
const titleCase = (t) => t.toLowerCase().replace(/(^|[\s\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bMc([a-z])/g, (m, c) => "Mc" + c.toUpperCase());
const autoTitle = (visits, fallback) => {
  const byLine = [...visits].sort((a, b) => parseInt(a.line) - parseInt(b.line) || String(a.line).localeCompare(String(b.line)));   // same order as the badge
  const bases = [...new Set(byLine.map((v) => v.n).filter(Boolean).map((n) => titleCase(n.replace(/\s+(RAPID|EXPRESS|OWL|LIMITED)$/i, ""))))];
  const dirs = [...new Set(visits.map((v) => v.d).filter(Boolean))];
  const name = bases.length ? bases.slice(0, 2).join(" / ") : fallback;
  return dirs.length === 1 ? name + " → " + (DIRS[dirs[0]] || dirs[0]) : name;
};
const shortStop = (n) => titleCase(n).replace(/\s+(St|Ave|Blvd|Dr|Rd|Way|Pl)\b/g, "");

// Soft cross-fade when a number changes (instead of snapping). Runs only when the displayed
// value differs from what this element showed last time; first paint never animates.
const fadeOnChange = (val) => (el) => {
  if (!el) return;
  const v = String(val);
  if (el.dataset.v !== undefined && el.dataset.v !== v && el.animate) {
    el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 2400, easing: "ease-in-out" });
  }
  el.dataset.v = v;
};

// Rough walk from HOME to a stop: straight-line distance +30% for the street grid, ~3 mph.
const walkText = (geo) => {
  if (!HOME || !geo || geo.length < 2) return "";
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (geo[0] - HOME.lat) * rad, dLon = (geo[1] - HOME.lon) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(HOME.lat * rad) * Math.cos(geo[0] * rad) * Math.sin(dLon / 2) ** 2;
  const m = 2 * R * Math.asin(Math.sqrt(a)) * 1.3;
  const mins = Math.max(1, Math.round(m / 80));
  const mi = m / 1609.34;
  return "≈ " + mins + " min walk · " + (mi < 0.1 ? "<0.1" : mi.toFixed(1)) + " mi";
};

// Lines seen at each stop over time, so a stop that serves 5 and 5R keeps its line tags even when only one is running now.
const rememberLines = (id, lines) => {
  try {
    const all = JSON.parse(localStorage.getItem("muniLines") || "{}");
    const cur = all[id] || [];
    const u = [...new Set([...cur, ...lines])];
    if (u.length !== cur.length) { all[id] = u; localStorage.setItem("muniLines", JSON.stringify(all)); }
    return u;
  } catch (e) { return lines; }
};

const PER_PAGE = 5;   // suggested stops per page (a widget cannot scroll, so keep the list short)

// Walk label for a straight-line distance in metres (+30% for streets, ~3 mph).
const walkLabel = (m) => {
  const w = m * 1.3, mi = w / 1609.34;
  return "≈ " + Math.max(1, Math.round(w / 80)) + " min walk · " + (mi < 0.1 ? "<0.1" : mi.toFixed(1)) + " mi";
};

const fmt = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export const render = ({ watch = DEFAULT_IDS, adding, data, ts, loading, error, rl, near = null, reqs = [] }, dispatch) => {
  if (API_KEY.startsWith("PASTE")) {
    return <div><div className="title">MUNI</div><div className="err">Add your 511.org token at the top of muni-arrivals.jsx</div></div>;
  }
  // Fetch (1 request). With `ids`, first saves the new stop list to ~/.muni-widget-stops.
  const fetchNow = (ids) => {
    if (loading) return;
    dispatch({ type: "LOADING" });
    const save = ids ? `umask 077 ; echo "${ids.join(" ")}" > "${STOPS_FILE}" ; ` : "";
    run(save + CMD)
      .then((out) => dispatch({ type: "RESULT", output: out }))
      .catch(() => dispatch({ type: "RESULT", output: "" }));
  };
  const addStop = () => {
    const el = document.getElementById("muni-add-input");
    const id = ((el && el.value) || "").trim();
    if (!/^\d{3,7}$/.test(id)) { if (el) el.style.borderColor = "#ff6b82"; return; }
    dispatch({ type: "SET_ADDING", value: false });
    if (!watch.includes(id)) fetchNow([...watch, id]);
  };
  const removeStop = (id) => fetchNow(watch.filter((x) => x !== id));
  const findNearby = () => {
    if (!NEAR_CMD || (near && near.busy)) return;
    dispatch({ type: "NEAR_START" });
    run(NEAR_CMD)
      .then((out) => dispatch({ type: "NEAR_RESULT", output: out }))
      .catch(() => dispatch({ type: "NEAR_RESULT", output: "" }));
  };
  const pg = (near && near.page) || 0;
  let seenEst = false, seenCrowd = false;   // which footer legend items are needed
  const hideCards = !!(adding && near && near.items);   // while browsing suggestions, hide the stop cards so the widget stays short
  const lineSort = (a, b) => parseInt(a) - parseInt(b) || String(a).localeCompare(String(b));
  const nearRow = (r) => {
    const dests = Object.keys(r.svc);
    const added = watch.includes(r.id);
    return (
      <div className="nrow" key={r.id}>
        <div className="ninfo">
          <div className="nname">{shortStop(r.name)}</div>
          <div className="nsub">stop {r.id} · {walkLabel(r.m)}</div>
          <div className="nsvc">
            {dests.length ? dests.slice(0, 3).map((d, i) => (
              <div key={i}><b>{r.svc[d].slice().sort(lineSort).join(", ")}</b>{d ? " → " + shortStop(DIRS[d] || d) : ""}</div>
            )) : "No buses right now"}
          </div>
        </div>
        <span className={"nadd" + (added ? " done" : "")} onClick={() => { if (!added) fetchNow([...watch, r.id]); }}>{added ? "Added" : "Add"}</span>
      </div>
    );
  };
  // Prefer 511's own count (from the response headers); fall back to our local tally.
  const limit = rl && rl.limit ? rl.limit : LIMIT;
  const left = rl && rl.remaining !== undefined ? rl.remaining : Math.max(0, LIMIT - recent(reqs).length);
  const source = rl && rl.remaining !== undefined ? "per 511" : "estimated";
  return (
    <div>
      <div className="title">
        <img className="logo" src={LOGO} alt="MUNI" /><span className="sub">arrivals</span>
        <span className="refresh" title="Add a stop" onClick={() => dispatch({ type: "SET_ADDING", value: !adding })} style={{ marginLeft: "auto" }}>{adding ? "×" : "+"}</span>
        <span className="refresh" title="Refresh now" onClick={() => fetchNow()}>↻</span>
      </div>
      {adding ? (
        <div>
        <div className="addrow">
          <input id="muni-add-input" type="text" inputMode="numeric" placeholder="Stop ID, e.g. 12345" autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") addStop(); }} />
          <button onClick={addStop}>Add</button>
        </div>
        <div className="nearbox">
          {NEAR_CMD
            ? <span className="nearlink" onClick={findNearby}>{near && near.busy ? "Searching…" : "📍 Suggest stops near home"}</span>
            : <div className="nmsg">Set HOME at the top of the widget file to find stops near your home.</div>}
          {near && near.msg ? <div className={"nmsg" + (near.err ? " err" : "")}>{near.msg}</div> : null}
          {near && near.items ? near.items.slice(pg * PER_PAGE, (pg + 1) * PER_PAGE).map(nearRow) : null}
          {near && near.items && near.items.length > PER_PAGE ? (
            <div className="pager">
              <span className={"nearlink" + (pg === 0 ? " off" : "")} onClick={() => dispatch({ type: "NEAR_PAGE", delta: -1 })}>‹ Prev</span>
              <span className="pgnum">{pg * PER_PAGE + 1}–{Math.min(near.items.length, (pg + 1) * PER_PAGE)} of {near.items.length}</span>
              <span className={"nearlink" + ((pg + 1) * PER_PAGE >= near.items.length ? " off" : "")} onClick={() => dispatch({ type: "NEAR_PAGE", delta: 1 })}>Next ›</span>
            </div>
          ) : null}
          {near && near.items ? <div className="nnote">Based on your HOME location. Uses 1–2 requests.</div> : null}
        </div>
        </div>
      ) : null}
      {error ? <div className="stale">{data ? "Couldn't refresh — showing " + fmt(ts) + " data. " : "Couldn't load. "}<span className="dbg">{String(error).split(API_KEY).join("***")}</span></div> : null}
      {watch.length === 0 && !hideCards ? <div className="none">No stops. Tap + to add one.</div> : null}
      {(hideCards ? [] : watch).map((id) => {
        const meta = META[id];
        const entry = data ? data[id] : null;
        const visits = entry ? entry.v : [];
        const shown = meta ? visits.filter((v) => meta.lines.includes(v.line)) : visits;
        const lines = meta ? meta.lines : rememberLines(id, [...new Set(visits.map((v) => v.line))]).sort((a, b) => parseInt(a) - parseInt(b) || String(a).localeCompare(b));
        const title = meta ? meta.label.replace(/^[\d\sR\/]+(?=[A-Za-z])/, "") : (entry && visits.length ? autoTitle(visits, (entry.name && shortStop(entry.name)) || "Stop " + id) : (entry && entry.name && shortStop(entry.name)) || "Stop " + id);
        const where = meta ? meta.where : (entry && entry.name ? shortStop(entry.name) : "");
        const badge = lines.length ? (lines.length > 3 ? lines.slice(0, 3).join(" / ") + " +" : lines.join(" / ")) : "?";
        const head = (
          <div className="head">
            <span className="badge">{badge}</span>
            <span className="label">{title}</span>
            <span className="remove" title="Remove this stop" onClick={() => removeStop(id)}>×</span>
          </div>
        );
        if (!entry) {
          return <div className="block" key={id}>{head}<div className="none">{error ? "No data" : "Loading…"}</div></div>;
        }
        const times = shown
          .map((v) => ({ line: v.line, m: minsUntil(v.t), est: !v.trk, term: !!v.term, crowd: ["standingAvailable", "crushedStandingRoomOnly", "full", "notAcceptingPassengers"].includes(v.occ) }))
          .filter((t) => !isNaN(t.m) && t.m >= 0)
          // Hide an untracked time that is probably a duplicate of a tracked bus on the same line (within 2 min).
          // Keep them at terminals (trips that start at this stop), where untracked estimates are normal.
          .filter((t, i, all) => !(t.est && !t.term && all.some((o) => !o.est && o.line === t.line && Math.abs(o.m - t.m) <= 2)))
          .sort((a, b) => a.m - b.m)
          .slice(0, MAX_PER_STOP);
        if (times.some((t) => t.est)) seenEst = true;
        if (times.some((t) => t.crowd)) seenCrowd = true;
        return (
          <div className="block" key={id}>
            {head}
            <div className="where">{where ? where + " · " : ""}stop {id}{entry && walkText(entry.geo) ? <span className="walk">{walkText(entry.geo)}</span> : null}</div>
            {times.length === 0 ? (
              <div className="none">{visits.length === 0 && !meta ? "No predictions right now (check the stop ID)" : "No predictions right now"}</div>
            ) : (
              <div className="times">
                {times.map((t, k) => (
                  <span key={k}>
                    {t.est ? <span className="tilde" title="No bus tracked yet">~</span> : null}
                    <span className={k === 0 ? "big" : "small"} ref={fadeOnChange(t.m === 0 ? "Now" : t.m)}>{t.m === 0 ? "Now" : t.m}</span>
                    {t.m === 0 ? null : <span className="unit">min</span>}
                    {t.crowd ? <span className="crowd" title="Standing room only" /> : null}
                    {lines.length > 1 ? <span className="tag">{t.line}</span> : null}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {seenEst || seenCrowd ? (
        <div className="foot">
          {seenEst ? "~ no bus tracked yet" : null}{seenEst && seenCrowd ? "  ·  " : null}{seenCrowd ? <span><span className="crowd" />standing room only</span> : null}
        </div>
      ) : null}
      <div className="foot">Updated {ts ? fmt(ts) : "—"}</div>
      <div className={"foot quota" + (left <= 6 ? " low" : "")}>{left} of {limit} requests left ({source})</div>
    </div>
  );
};

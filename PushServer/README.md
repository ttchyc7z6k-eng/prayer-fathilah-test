# Kitaban Mawquta V21.1.33 — written notifications backend (candidate)

## What this implements

- Three prayer entry pushes: Fajr; Dhuhr & Asr together; Maghrib & Isha
  together; plus Night Prayer at the start of Fathilah (Islamic midnight), independently selectable. Uses the exact pinned v21.1.31 `solar` and `schedule` functions.
  Existing foreground sounds/Fathilah notifications remain independent.
- New crescent forecast: on adjusted Hijri day 29 or 30, starting at 10:00
  local time (a proposed default), evaluates the same sunset/optimal viewing
  model as the app. Send once on a qualifying evening if the **displayed**
  rounded score is 51% or higher. Uses the app's weather preference and the
  same weather score calculation; if weather is enabled but unavailable, wait
  rather than send an astronomy-only result as a combined score. No claim of
  confirmed sighting or calendar correction. The next month name uses the
  synchronized Hijri correction. Rechecks approximately every 5 min;
  weather results are cached up to 30 min.
- First-of-month announcement attributed to the Najaf office of Sistani, separate from the
  astronomical forecast. Poll the affiliated Centre for Astronomical Studies and Research
  crescent page (https://arabic.nojumi.org/WebPages/Crescent.aspx) every 10 minutes near the
  Iraqi Hijri month boundary (civil days 27 through 2). Validate explicit office statement,
  article title/section, source identity, first Gregorian date, month and year, freshness and
  reasonable calendar consistency. Reject predictions, inconsistent/stale articles and unknown
  formats; if a source is unavailable, no notification is sent. Deliver once per announced month.
  Tapping opens the particular centre article. This relays the published Najaf office announcement,
  not a claim of universal local sighting; does not automatically change the app calendar.
- Local solar and umbral lunar eclipses, visible geometrically from selected
  coordinates. Send 15 minutes ahead of the local visible beginning and list
  duration from local beginning to astronomical end, plus clearing time. If
  the disc sets before the end, indicate when local viewing ceases. Purely
  penumbral lunar eclipses are intentionally excluded as a provisional design
  choice. This is an astronomical horizon calculation, not a cloud forecast.
  Solar warning recommends eye protection.
- Arabic/English independently configured. All seven selections default on,
  but the master push service remains OFF until explicit activation and system
  permission. User can select/deselect them. Device test uses actual Web Push
  once connected. Text can be shown while the installed PWA is closed.
- Opt-in transmits selected lat/lon, timezone, language, clock format, Hijri
  offset, weather/notification choices, and the device push endpoint and
  encryption keys. These are stored durably in SQLite. No name, login, phone
  number or email required. A random device credential is stored locally and
  only its SHA-256 hash on the server. Unsubscribe deletes server data; if
  offline, local unsubscribe occurs and remote deletion retries on reconnect.
- Existing location is re-synced when app opens/changes location or settings.
  A closed PWA cannot automatically determine a new travel location.
- Jobs are claimed per device/event in SQLite before delivery. No late
  prayer/eclipse messages after the configured 90-second window; the push
  service receives a similarly limited TTL. A transient provider response
  can retry within the window; ambiguous network errors are not blindly
  resent. Closed-phone receipt time is ultimately controlled by network/OS.
  Forecast notification expires by sunset (TTL at most 1 hour).

## Deploy after approval

This cannot run on static GitHub Pages alone. Use an approved always-on Node
24+ service behind an HTTPS reverse proxy, with a persistent private volume
and outbound connections to the Apple/Google/Mozilla/Microsoft push endpoints
and Open-Meteo and arabic.nojumi.org. Select a provider and review its costs, capacity, privacy and
rate limits before production. One active scheduler process is recommended.

```sh
cd PushServer
npm ci --omit=dev
# Generate ONE pair; put the result in PRIVATE server environment variables.
node -e "console.log(require('web-push').generateVAPIDKeys())"
```

Environment variables:

- KITABAN_APP_ORIGIN: https://ttchyc7z6k-eng.github.io (origin only)
- VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY: generated pair
- VAPID_SUBJECT: actual operator contact, e.g. mailto:address@example.com
  (replace with an authorized real address, not the example)
- KITABAN_DB: absolute private persistent SQLite path, e.g. /data/kitaban.sqlite
- HOST: 127.0.0.1 by default (use 0.0.0.0 in a private container behind proxy)
- PORT: 8080 default

Start `npm start`. The scheduler runs every 15 seconds. Only app-origin
CORS requests, allowlisted provider endpoints, constrained inputs and
per-device tokens are accepted. Expose the HTTPS endpoint, never the database
or secrets. Configure reverse-proxy request limits and rate limits, monitor
availability and error rates, and back up production keys/database securely.
Do not rotate VAPID keys without a resubscription/migration plan. The candidate
has not had a production security review or production load test.

Set `window.KITABAN_PUSH_API` in App/push-config.js to the approved HTTPS
service base URL. Keep public key discovery on /v1/key. Publish App/ only as
the existing PWA, never PushServer/ or private material under its public root.
GitHub Pages can continue to serve the existing web app. Do NOT send artificial
notifications to real users during testing. Use a test origin/account/device.

## Tests

- `npm test`: prayer parity across locations/dates; VAPID/encrypted payload
  generation; API opt-in, auth, duplicate prevention, retry, deletion, test
  throttle; crescent threshold and month rollover, weather fallback; eclipse
  local timing, duration and geographic exclusion; Night Prayer parity and independent selection; office source parsing, stale/prediction rejection and once-per-month delivery.
- `node ../Tests/push-worker.cjs`: mocked service-worker event display/click.
- `CHROME=/path/to/chromium node ../Tests/browser.cjs`: both languages, six
  tabs, offline caches, widget guide, settings, unconfigured push controls.
- `CHROME=/path/to/chromium node ../Tests/push-browser.cjs`: actual page +
  backend API opt-in/config/test/unsubscribe with **mock OS transport**.
- `node ../Tests/prayers.cjs` and `node ../Tests/moon.cjs`: original widget
  simulation regressions.

Real Apple/Google delivery on a physical device, live source polling and weather integration
from the production host, cost and scalability are not yet verified.

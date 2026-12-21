# Crescent module change record — v19.3.17
Date: 21 December 2026
Target: GitHub test only — ttchyc7z6k-eng/prayer-fathilah-test (main)
No Netlify production release.

## Accepted changes implemented
- Arabic chronology: LEFT outward arrow ‹ advances one day/month; RIGHT outward arrow › goes to previous day/month.
- English chronology: LEFT outward arrow ‹ goes to previous day/month; RIGHT outward arrow › advances.
- Applied to primary monthly calendar, primary daily calendar, crescent monthly calendar, crescent daily navigation, and world-map accordion daily navigation. Touch-swipe navigation follows the side-arrow assignment. Touches inside the map canvas remain geographic pan/zoom, not date swipes.
- Kept the existing 'Back to calendar' button and its behavior unchanged.
- In the crescent sighting adjustment box, 'Include weather' is enabled by default. A user's saved unchecked state is preserved; reset to defaults re-enables it.
- Weather fetch is now possible for **every explicitly opened day**, irrespective of Hijri month phase, when Open-Meteo hourly data covers that date. The present endpoint requests up to 5 past days and 16 forecast days. Dates beyond that coverage show unavailable instead of invented data.
- One hourly dataset per location (rounded to 0.01 degree) is shared across dates and stored locally for 3 hours after a successful fetch. Failed fetches are not persisted as 3-hour successful results; a short 30-second retry guard limits storms of failed requests.
- Weather includes only cloud cover and horizontal visibility near the day's astronomical best-viewing time. Global visibility map remains astronomy-only.
- If weather is absent for the month sighting assessment, keep the astronomical percentage with the exact approved Arabic messages 'تقييم فلكي فقط' / 'بيانات الطقس غير متاحة حالياً'; do not automatically change Hijri dates on that basis.

## Preserved decisions
- Do not change the existing crescent score formula, approved color palette, prayer-time logic, calendar adjustment activation, application icon, navigation order, or separate Tuya smart-light scripts.
- The manual and automated Hijri calendar adjustment actions are not activated by this version.

## Checks and caveats
- JavaScript syntax validated for crescent.js and all inline scripts of index.html; GitHub file readback verified.
- Mock weather-response test verified reuse of one API response for multiple selected days at a location and unavailable data outside the requested coverage.
- Actual Open-Meteo network and iOS/Android visual testing were **not** performed, so live weather availability and rendering are not yet confirmed.
- No official Netlify deployment was performed.

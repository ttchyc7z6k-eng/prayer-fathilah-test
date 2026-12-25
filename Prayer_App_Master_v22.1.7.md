# Kitaban Mawquta v22.1.7

Release candidate, based on official v22.1.6. The only juristic profile revised is School of Sheikh Ahmad ibn Zayn al-Din al-Ahsai (مدرسة الشيخ الأحسائي).

Source: Jawamiʿ al-Kalim, vol. 7, Abridged Al-Risala al-Haydariyya, pp. 178–182 (user-supplied photographs). User-approved computational convention: added shadow relative to the noon shadow.

- Dhuhr: ends at 7/7 (unchanged).
- Asr: begins at 2/7 (a pragmatic approximation chosen by the user), ends at 14/7 (unchanged).
- Maghrib: legal Maghrib after eastern redness disappears (existing computational proxy unchanged), through disappearance of western red twilight.
- Isha Fathilah: western twilight disappearance (existing solar depression 15°), through first third of the night.
- No additional Fathilah grace period.
- Night prayer: only two actual periods, ordinary time (gray) from religious midnight to beginning of last third; Fathilah (existing green) from last third to true dawn. Calculation of the night uses sunset to true dawn. Before midnight the prayer is not active. Calendar first time and card entry show midnight; Fathilah column/marker still shows beginning of last third. Existing notification code and all other profiles are preserved.
- Existing common computational proxies, intention rules, crescent code, widgets and settings are unchanged.

Verification: 424 date/location combinations across official and preview, including all other profiles and Unified timing, and checks of night prayer before midnight, during ordinary time, and during Fathilah. JavaScript syntax checks passed.

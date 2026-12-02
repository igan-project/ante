---
"yugajs": patch
---

Fixes at the ends of the range of dates (±8.64e15 ms), found by the fast-check properties (#122):

- A wall clock past the last UTC day in a time zone east of UTC (or before the first one west of UTC) is no longer invalid when its instant is in the range. `yuga(8.64e15, { zone: "Asia/Tokyo" }).tz("Pacific/Chatham", true)` gave `NaN`, it is now 8639999986500000 (Temporal's). The same goes for `set`, `add`, `startOf` / `endOf` and parsing in a time zone near the ends.
- `startOf` / `endOf` of hours, minutes and seconds past the range are invalid, the same as `add`, Day.js and Moment.js. `yuga(8.64e15).endOf("s")` was 8640000000000999 and valid (formatted `"0NaN-NaN-…"`).
- `diff(…, { exact: true })` in days or longer no longer throws Temporal's `RangeError` from the ends of the range. It is Temporal's `until` wherever Temporal can total it, otherwise the whole units are still `until`'s and the fraction is that of the same unit 400 years toward the epoch.
- `diff` in months, quarters and years from the ends of the range is no longer `NaN`: the anchors past the range are taken 400 years toward the epoch, so `yuga(8.64e15).diff(0, "M")` is 3285488, Temporal's whole months (Day.js and Moment.js give `0`).

No speed change on the rest of the range, the edge handling only runs once a value is out of it. Core size: 6949 → 7138 B brotli (`pnpm size` 6.92 → 7.11 kB).

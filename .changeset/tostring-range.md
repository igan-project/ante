---
"yugajs": patch
---

`toString()` in a time zone other than the system's no longer breaks near the ends of the supported range (`yuga.tz(-8.64e15, "America/New_York")` gave `"Inv undefined Date undefined undefined …"`). It is built from the cached fields instead of a `Date` shifted by the offset, which is also faster (1105 → 710 ns, 965 → 570 ns in UTC). `offsetName()` in the system's time zone now follows runtime changes to `TZ` the same as `Date` and `toString()` (its formatter was cached for the first system time zone), at the cost of a `Temporal.Now.timeZoneId()` per call (about 600 → 780 ns). Core size: 6.85 → 6.86 kB (`pnpm size`).

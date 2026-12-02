---
"yugajs": patch
---

`toString()` in a time zone other than the system's no longer breaks near the ends of the supported range (`yuga.tz(-8.64e15, "America/New_York")` gave `"Inv undefined Date undefined undefined …"`). It is built from the cached fields instead of a `Date` shifted by the offset, which is also faster (1105 → 710 ns, 965 → 570 ns in UTC). `offsetName()` in the system's time zone now follows runtime changes to `TZ` the same as `Date` and `toString()` (its formatter was cached for the first system time zone), at the cost of a `Temporal.Now.timeZoneId()` per call (about 600 → 780 ns).

`yuga.tz.setDefault(zone)` now always means that zone, even when it is the system's: it no longer becomes `undefined` (the system's time zone), so new instances stay in it when `TZ` changes at runtime. `setDefault()` and `setDefault(undefined)` still follow the system's time zone. The trade-off: with the default set to the system's own zone, instances take the named time zone path, creating one is unchanged (about 21 ns) but the first getter takes about 140 ns instead of 60 ns (`format()` 213 → 258 ns). Without a default nothing changes.

Core size: 6928 → 6920 B brotli (`pnpm size` stays 6.9 kB).

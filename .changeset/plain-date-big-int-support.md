---
"yugajs": minor
---

**Breaking:** `Temporal.PlainDate`, `Temporal.PlainDateTime` and BigInt parsables move out of core into two extensions, which saves 85 B (brotli) of core (7599 → 7514 B). Apps that pass them install the extension:

- `yuga.extend(plainDateSupport)` from `yugajs/extension/plain-date-support` reads `Temporal.PlainDate` and `Temporal.PlainDateTime` in the instance's time zone, in any calendar, as before (325 B).
- `yuga.extend(bigIntSupport)` from `yugajs/extension/big-int-support` reads BigInt epoch milliseconds, Day.js's `bigIntSupport` (116 B).

Without them these values are invalid, not a throw. `Temporal.ZonedDateTime` and `Temporal.Instant` stay in core, and so does `yuga.unix(bigint)`. Any other parsable the `Date` constructor throws on (`Temporal.PlainTime`, a handler that throws) is now invalid too.

`array-support` and `object-support` read their wall clock without building a `Temporal.PlainDateTime`, about 18% faster (`yuga([2024, 4, 15])` 505 → 408 ns) and smaller (339 → 308 B and 452 → 443 B).

The `iso` extension hands core its wall clocks as an ISO string (3 fraction digits) rather than a `Temporal.PlainDateTime`, so it works without `plain-date-support`.

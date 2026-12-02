---
"yugajs": patch
---

ISO 8601 expanded years (a sign and 6 digits) are read and written as ISO 8601, an intentional difference from Day.js (see `docs/dayjs-parity.md`):

- Parsing `"-000001-01-01T10:00"` gives the exact wall clock in the instance's time zone (local, `yuga.utc` or `yuga.tz`), or at its offset (`Z`, `+02:00`) with an ISO 8601 fraction (`.5` is 500 ms). It went through `Date`, which reads the time in the system's time zone even for `yuga.utc` (off by the local mean time, 4:56:02 in New York), and WebKit's `Date` reads `-000001` as the year 1. They are read by Day.js's regex, which now takes the expanded year and an offset. A date alone (`"-000001-01-01"`) is now midnight in the instance's time zone like `"2024-05-15"`, it was UTC midnight.
- `YYYY` writes years outside 0-9999 with a sign and 6 digits (`-000001`, `-000100`, `+010000`), the same as `toISOString()` and Temporal's `toString()`, so `format()` and `toISOString()` agree. They were `00-1`, `-100` and `10000`. `YYYY` parses them back. `YY` is the last 2 digits of that year: `01` for -1 (it was `-1`) and `05` for 5 like Moment.js (it was `5`).

Core size: 6949 → 7006 B brotli (`pnpm size` 6.92 → 6.98 kB). Parsing 4-digit strings is unchanged in speed, and `format()` is faster (the default template 67 → 55 ns): years 1000-9999 skip the padding.

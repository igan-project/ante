---
"yugajs": patch
---

Core is 88 B smaller (6960 → 6872 B brotli), with no change in speed: `fromWall` and `toISOString` read their UTC fields through `fieldsAt`, the `Intl` part lookups (month names, day periods, time zone names) share one helper, an exact `diff` always uses Temporal's `total`, and parsing with several formats reuses the single-format path.

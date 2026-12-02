---
"yugajs": minor
---

ISO 8601 and RFC 9557 parsing (#118):

- Core: leap seconds (`23:59:60` is `23:59:59`, the same as Temporal) and lowercase `t` / `z` are read the same in every engine, ordinal dates (`2024-136`) are invalid instead of `2025-01-06`, and `toISOString(true)` keeps the instance's offset (Moment.js's).
- New `yugajs/extension/iso`: RFC 9557 strings, Temporal's `toString` (`2024-05-15T10:20:30+02:00[Europe/Paris]`, read in that time zone, so `yuga(instance.toTemporal().toString())` is the same instance), the basic format with an offset, `+02` and `+05:30:15` offsets, comma fractions, and week (`2024-W20-3`) and ordinal (`2024-136`) dates, the same as Temporal.

Core hooks `yuga.$.parseString` (strings core can't read) and `yuga.$.zoneOf` (the time zone of a string), which the extension uses.

Core size: 7453 → 7599 B brotli (`pnpm size` 7.44 → 7.58 kB), the extension is 618 B.

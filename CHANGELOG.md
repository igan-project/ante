# @igan/ante

## 0.1.0

### Minor Changes

- 68d4952: Move to Temporal and reach Day.js core parity: parsing (ISO 8601, loose strings, custom formats), get/set, manipulation, queries, `diff`, formatting in any `Intl` locale, time zones and Temporal conversions, in 6.15 kB brotli. Needs native `Temporal` (Node.js 26+) or `temporal-polyfill`.

### Patch Changes

- 3ee1481: Parse locale meridiems with `A` / `a`: `Intl` locales' words (`ДП`, `午後`, `a. m.`) now read back instead of making the date invalid. Meridiems are matched case-insensitively against the locale's own words, and other words are invalid.

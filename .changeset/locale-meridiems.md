---
"antejs": patch
---

Parse locale meridiems with `A` / `a`: `Intl` locales' words (`ДП`, `午後`, `a. m.`) now read back instead of making the date invalid. Meridiems are matched case-insensitively against the locale's own words, and other words are invalid.

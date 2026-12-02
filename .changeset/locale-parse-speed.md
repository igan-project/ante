---
"yugajs": patch
---

Faster first use of an `Intl` locale, string parsing and `yuga.extend`. An `Intl` locale builds its `weekStart`, `yearStart` and `ordinal` on first read, like its names, with getters shared by every locale, so resolving one is 2.4x faster (2.9 → 1.2 µs). A trailing `Z` in a parsed string is found without a regex: local strings parse 10% faster, UTC, offset and invalid strings 6-9%. `yuga.extend` and `yuga.plug` no longer build a closure per call (13-20% faster on first install). Core is 51 B larger (6872 → 6923 B brotli).

---
"yugajs": patch
---

`offsetName()` is twice as fast (1380 → 690 ns) and `toString()` in a time zone other than the system's a third faster (1900 → 1200 ns): the time zone name is sliced from `Intl.DateTimeFormat#format` instead of `formatToParts`. Core is 10 B larger (6872 → 6882 B brotli, `pnpm size` still 6.85 kB).

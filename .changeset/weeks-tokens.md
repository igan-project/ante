---
"yugajs": minor
---

**Breaking:** the week format tokens `w`, `ww` (the locale's week) and `W`, `WW` (the ISO week), and parsing `w` and `ww`, move from core to `yugajs/extension/weeks`, where Day.js has them (its `weekOfYear` and `isoWeek` plugins). Templates and formats that use them need `yuga.extend(weeks)`; without it they are literal text (`format("w")` is `"w"`), the same as Day.js. Core is 74 B smaller (7527 → 7453 B brotli), the extension grows by 218 B (358 → 576 B). `week()`, `quarter()` and `yuga.$.weekOfYear` stay in core.

Add `yuga.$.parseTokens`, the format parsing tokens of extensions: `(yuga.$.parseTokens ??= {})[token] = [pattern, apply]`, where `apply(wall, raw, locale)` changes the parsed wall-clock values once the date is known. `weeks` uses it for `w` and `ww`.

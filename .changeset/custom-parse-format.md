---
"yugajs": minor
---

**Breaking:** format parsing moves out of core into `yugajs/extension/custom-parse-format`, the same split as Day.js's `customParseFormat` plugin. Core is 1,175 B smaller (7,600 → 6,425 B brotli), and the extension is 1,649 B. Format-less parsing stays in core (ISO 8601, Day.js's loose `YYYY-MM-DD HH:mm:ss.SSS` strings, the `Date.parse` fallback, numbers, dates, Temporal values), and so does `format()` with all its tokens.

Without the extension, a string with a format is invalid (`NaN`), never a throw. That covers `yuga(string, format)`, a list of formats, strict parsing, `{ format }` options, `yuga.utc(string, format)` and `yuga.tz(string, format, zone)`.

Migration: apps that parse formats install the extension once, before parsing:

```ts
import { yuga } from "yugajs";
import { customParseFormat } from "yugajs/extension/custom-parse-format";

yuga.extend(customParseFormat);
yuga("15/05/2024", "DD/MM/YYYY"); // as before
```

- `yuga.$.tokensMap` and `yuga.$.parseTwoDigitYear` are set by the extension, they're no longer on `yuga.$` without it.
- `localized-format` still expands `L`, `LT`… when parsing, through `yuga.$.parseFormat`, which the extension now calls. `weeks` still parses `w` and `ww`, through `yuga.$.parseTokens`, which the extension now reads. Install them with it, in any order.
- Values that aren't strings ignore the format, strict parsing included: `yuga(date, "YYYY-MM-DD", true)` is the date, it used to be invalid.
- New on `yuga.$`: `parseFormatted(input, config, timeZone)`, the hook core calls for strings with a format (set by the extension), and `fromWall(wall, timeZone)`, the epoch milliseconds of wall-clock values.
- `Config` has `strict`, and its `format` can be a list of formats (`yuga(string, { format: [...], strict: true })`).

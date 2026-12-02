---
"yugajs": patch
---

Formats with many unclosed brackets (`"[[[[…"`) no longer take quadratic time in `format`, format parsing, `localizedFormat` and `duration.format` (a 50,000-character template took about 2 s, it now takes about 20 ms). Text in brackets is literal up to 256 characters.

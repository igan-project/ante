---
"yugajs": patch
---

`plain-date-support` reads wall clocks with core's `yuga.$.fromWall`: `Temporal.PlainDateTime` and `PlainDate` past the last (or before the first) UTC day that are still in the range in their time zone are valid again (they were `NaN` since #130), and reading them is faster (in a named time zone 404 → 126 ns, local 256 → 192 ns). The extension is 325 → 216 B brotli.

---
"yugajs": patch
---

Faster `yuga()`, `yuga(number)`, `yuga(Date)`, `yuga.unix()` and comparing with a `Date` (`isBefore(new Date())`): no config object is built for them. Extensions that replace `yuga.$.parse` or `yuga.$.zone`, or set `yuga.$.zoneOf`, still see these calls.

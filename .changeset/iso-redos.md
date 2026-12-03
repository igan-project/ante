---
"yugajs": patch
---

`yugajs/extension/iso`: strings with many RFC 9557 annotations that don't match (`"…[!a=b][!a=b]…x"`) no longer take exponential time (code scanning alert 8). An annotation's name can't start with `!` or contain `[`; every valid annotation reads as before.

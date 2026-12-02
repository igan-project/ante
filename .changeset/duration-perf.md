---
"yugajs": patch
---

`yuga.duration` is faster: from milliseconds 47 → 29 ns, from an object 76 → 59 ns, from an ISO string 264 → 125 ns, and `duration.add(5, "minutes")` 47 → 28 ns. The constructor only balances a number, objects, ISO strings and `Temporal.Duration`s are parsed outside it (a small constructor is inlined), an ISO string is matched once (not `test` then `exec`) into one object literal, and every duration has the same shape. The duration plugin is 1 B smaller (1653 → 1652 B brotli), core is unchanged.

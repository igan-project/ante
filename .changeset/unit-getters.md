---
"yugajs": patch
---

The unit getters (`millisecond()` … `year()`) read the fields cache by index instead of one shared `this[unit]` lookup that turns megamorphic once a few units are read: in UTC and other time zones 17.6 → 9.8 ns, `week()` 15.3 → 8.8 ns, and the setters 8–24% faster (core +23 B brotli).

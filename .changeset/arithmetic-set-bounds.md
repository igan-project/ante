---
"yugajs": patch
---

Faster setters (`hour(5)`, `date(5)`, `day(2)`, `set`), `startOf`/`endOf` and `add` of days and weeks. Inside one UTC offset the result is computed from the epoch without building a `Date`, DST transitions and the ends of the range keep the previous path.

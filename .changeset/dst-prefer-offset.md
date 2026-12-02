---
"yugajs": patch
---

DST fixes, checked against Temporal at every transition of 14 time zones:

- `set` and the unit setters (`hour(n)`, `minute(n)`, `date(n)`, `month(n)`, …) keep the instance's offset in the repeated hour of a DST fall back when it is still valid for the new wall clock, like Temporal's `with` and Luxon: `minute(0)` of the second 01:30 is now the second 01:00 (it was the first, an hour earlier). Day.js and Moment.js give the first one.
- `add(0, "day")` (and months, years) is the same instant, like Temporal's `add`, instead of moving the second 01:30 to the first.
- `startOf` / `endOf` of `hour`, `minute` and `second`, and comparisons by them, are wall-clock boundaries (Temporal's `round` with `"floor"`) across offset changes that aren't whole hours: 01:30+10:30 on Lord Howe's DST end starts its hour at 01:00+11:00 (it was 01:30+11:00).
- `set` and the setters are 10-20% faster in the system's time zone and in named time zones.

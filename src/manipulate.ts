import type { ante } from "./index.js";
import {
  daysInMonth,
  daysInYear,
  fromWall,
  isUndefined,
  lengths,
  shortUnit,
  timeClip,
  wallOf,
} from "./internal.js";

/**
 * The epoch milliseconds of an instance with an amount of a unit added, Day.js core's `add` (see
 * `Ante#add`).
 *
 * - `y`, `q` and `M` move the wall clock and clamp the date to the end of the month (Jan 31 + 1 month
 *   is Feb 29 in 2024), fractions of the resulting month or year are truncated.
 * - `w` and `d` (or `D`) move the wall clock by whole days (rounded), keeping the time across DST.
 * - `h`, `m`, `s` and `ms` (or a missing or unknown unit) are absolute time.
 */
export const valueOfAdd = (instance: ante.Ante, value: number, uglyUnit?: ante.Unit): number => {
  const number = Number(value);
  const unit = shortUnit(<ante.Unit>uglyUnit);
  // NOTE: Hours, minutes, seconds and milliseconds (or a missing or unknown unit) are absolute time,
  // the same as Day.js. perf, comparing the unit is faster than looking it up in `lengths`.
  if (unit !== "y" && unit !== "q" && unit !== "M" && unit !== "w" && unit !== "d" && unit !== "D")
    return timeClip(instance.$epoch + number * (lengths[unit] ?? 1));

  const wall = wallOf(instance);

  if (unit === "w" || unit === "d" || unit === "D") {
    wall[2] += Math.round(number * (unit === "w" ? 7 : 1));
  } else {
    // NOTE: Truncated the same as `Date`'s setters, `$M + number` is what Day.js sets.
    if (unit === "y") wall[0] = Math.trunc(wall[0] + number);
    else wall[1] = Math.trunc(wall[1] + number * (unit === "q" ? 3 : 1));

    // NOTE: The month overflows into the year in `fromWall`.
    wall[2] = Math.min(wall[2], daysInMonth(wall[0], wall[1]));
  }

  return fromWall(wall, instance.$zone);
};

/**
 * The epoch milliseconds of the start of a unit (or its end with `end`, the start of the next unit
 * minus 1 ms), in the instance's time zone. Unknown units, `ms` and a missing unit are the epoch.
 *
 * - `y`, `q`, `M`, `w` and `d` (or `D`) are wall-clock midnights, a midnight the time zone skips
 *   moves forward.
 * - `h`, `m` and `s` keep the offset of the instance (the second 01:30 of a DST fall back starts its
 *   hour at the second 01:00).
 *
 * @param weekStart - The first day of the week for `w` (0 is Sunday). `isoWeek` starts on Monday.
 */
export const valueOfStartOf = (
  instance: ante.Ante,
  uglyUnit?: ante.Unit | "isoWeek",
  weekStart = 0,
  end = false
): number => boundsOf(instance, uglyUnit, weekStart, end ? 2 : 1)[end ? 1 : 0];

/**
 * The `[start, end]` of a unit, see `valueOfStartOf`: only the start (`which` 1), only the end (2,
 * the start is `NaN`) or both (3).
 *
 * NOTE: Both read the fields and resolve the unit once, comparisons by unit need both.
 */
export const boundsOf = (
  instance: ante.Ante,
  uglyUnit: ante.Unit | "isoWeek" | undefined,
  weekStart: number,
  which: 1 | 2 | 3
): [number, number] => {
  let unit = shortUnit(<ante.Unit>uglyUnit);
  const epoch = instance.$epoch;
  const size = lengths[unit]!;

  // NOTE: Units shorter than a day keep the offset of the instance.
  if (size < 864e5) {
    const { h, m, s, ms } = instance;
    const start = epoch - ((((h * 60 + m) * 60 + s) * 1e3 + ms) % size);

    return [start, start + size - 1];
  }

  if (!unit) {
    // NOTE: Unknown units are the epoch, without reading the fields.
    if (!/^isoWeeks?$/i.test(<string>uglyUnit)) return [epoch, epoch];

    unit = "w";
    weekStart = 1;
  }

  const wall = wallOf(instance);
  // NOTE: The end steps the index of the unit by its size.
  let index: 0 | 1 | 2 = 2;
  let step = 1;

  if (unit === "y" || unit === "q" || unit === "M") {
    if (unit === "y") {
      index = wall[1] = 0;
    } else {
      index = 1;
      if (unit === "q") wall[1] -= wall[1] % (step = 3);
    }
    wall[2] = 1;
  } else if (unit === "w") {
    wall[2] -= (instance.d - weekStart + 7) % (step = 7);
  }

  wall.fill(0, 3);

  const start = which === 2 ? NaN : fromWall(wall, instance.$zone);

  if (which === 1) return [start, NaN];

  if (which === 3 && isUndefined(instance.$zone)) {
    // NOTE: In the system's time zone, the start plus the days of the unit is cheaper than another
    // `Date` from fields. It is the end (plus 1 ms) when it lands on the expected local midnight,
    // otherwise the offset changed (DST) and the next start is built from the wall clock below.
    const [year, month, date] = wall;
    const days =
      index === 2
        ? step
        : index === 1
          ? daysInMonth(year, month) +
            (step === 3 ? daysInMonth(year, month + 1) + daysInMonth(year, month + 2) : 0)
          : daysInYear(year);
    const next = new Date(start + days * 864e5);
    const expected =
      index === 2
        ? date + step - (date + step > daysInMonth(year, month) ? daysInMonth(year, month) : 0)
        : 1;

    if (!(next.getHours() || next.getMinutes() || next.getSeconds()) && next.getDate() === expected)
      return [start, next.getTime() - 1];
  }

  wall[index] += step;

  return [start, fromWall(wall, instance.$zone) - 1];
};

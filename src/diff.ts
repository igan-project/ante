import type { yuga } from "./index.js";
import { cycle, lengths, shortUnit } from "./internal.js";
import { valueOfAdd } from "./manipulate.js";

/**
 * The Temporal unit each calendar unit is measured in (the quarter in months), time units are exact
 * time.
 */
const temporalUnits: Partial<Record<yuga.Unit.Short, Temporal.DateUnit>> = {
  d: "day",
  w: "week",
  M: "month",
  q: "month",
  y: "year",
};

/**
 * Moment's (and Day.js's) month difference: whole months from `a` to `b` plus the fraction of the
 * month around `b`, months are added with the date clamped (Jan 31 + 1 month is Feb 29).
 */
const monthDiff = (a: yuga.Yuga, b: yuga.Yuga): number => {
  if (a.D < b.D) return -monthDiff(b, a);

  const whole = (b.y - a.y) * 12 + (b.M - a.M);
  const anchorOf = (months: number) => {
    const anchor = valueOfAdd(a, months, "M");

    // NOTE: Past the ends of the range, the anchor is the one 400 years (a cycle) toward `a`, moved
    // back (the calendar and the time zone's rules repeat).
    return anchor === anchor
      ? anchor
      : valueOfAdd(a, months - Math.sign(months) * 4800, "M") + Math.sign(months) * cycle;
  };
  const anchor = anchorOf(whole);
  const behind = b.$e < anchor;
  const anchor2 = anchorOf(whole + (behind ? -1 : 1));

  return -(whole + (b.$e - anchor) / (behind ? anchor - anchor2 : anchor2 - anchor)) + 0;
};

/**
 * The difference between two instances in a unit, see `Yuga#diff`.
 *
 * NOTE: `other` must be in the time zone of `instance`.
 */
export const diff = (
  instance: yuga.Yuga,
  other: yuga.Yuga,
  uglyUnit?: yuga.Unit,
  options?: boolean | yuga.DiffOptions
): number => {
  const { float, exact } = typeof options === "object" ? options : { float: options };
  const unit = uglyUnit && shortUnit(uglyUnit);
  let result: number;

  if (!instance.$v || !other.$v) return NaN;

  if (exact && unit && temporalUnits[unit]) {
    const temporalUnit = temporalUnits[unit]!;
    // NOTE: Both are valid, so both are built.
    const start = <Temporal.ZonedDateTime>other.$T;
    const end = <Temporal.ZonedDateTime>instance.$T;

    try {
      // NOTE: perf, whole units are rounded by `until` itself, `total` would do the calendar math again.
      result = start.until(end).total({ unit: temporalUnit, relativeTo: start });
    } catch {
      // NOTE: At the ends of the range, the unit after the whole ones ends past it and Temporal
      // throws. The whole units are `until`'s, the rest is a fraction of the same unit 400 years (a
      // cycle) toward the epoch (the calendar and the time zone's rules repeat), its months and years
      // end on the day of `start` (clamped) the same as `total`.
      const units = `${temporalUnit}s` as const;
      const duration = start.until(end, { largestUnit: temporalUnit });
      const anchor = start.add({ [units]: (result = duration[units]) });
      const moved = anchor.add({ milliseconds: anchor.epochMilliseconds > 0 ? -cycle : cycle });
      let next = moved.add({ [units]: duration.sign || 1 });

      if (!lengths[unit]) next = next.with({ day: start.day });
      // NOTE: Whole units only when truncated, a fraction close to 1 can round up.
      if (float)
        result +=
          (end.epochMilliseconds - anchor.epochMilliseconds) /
          Math.abs(next.epochMilliseconds - moved.epochMilliseconds);
    }
    result /= unit === "q" ? 3 : 1;
  } else if (exact) {
    // NOTE: Time units (and a missing or unknown unit, milliseconds) are exact time, no Temporal needed.
    result = (instance.$e - other.$e) / ((unit && lengths[unit]) || 1);
  } else if (unit === "M" || unit === "q" || unit === "y") {
    result = monthDiff(instance, other) / (unit === "M" ? 1 : unit === "q" ? 3 : 12);
  } else {
    result =
      (instance.$e -
        other.$e -
        (unit === "d" || unit === "w" ? (other.utcOffset() - instance.utcOffset()) * 6e4 : 0)) /
      ((unit && lengths[unit]) || 1);
  }

  return (float ? result : Math.trunc(result)) + 0;
};

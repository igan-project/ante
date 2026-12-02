import type { yuga } from "./index.js";
import { lengths, shortUnit } from "./internal.js";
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
  const anchorOf = (months: number) => valueOfAdd(a, months, "M");
  const anchor = anchorOf(whole);
  const behind = b.$epoch < anchor;
  const anchor2 = anchorOf(whole + (behind ? -1 : 1));

  return -(whole + (b.$epoch - anchor) / (behind ? anchor - anchor2 : anchor2 - anchor)) + 0;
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

  if (!instance.$valid || !other.$valid) return NaN;

  if (exact && unit && temporalUnits[unit]) {
    const temporalUnit = temporalUnits[unit]!;
    // NOTE: Both are valid, so both are built.
    const start = <Temporal.ZonedDateTime>other.$Temporal;
    const end = <Temporal.ZonedDateTime>instance.$Temporal;

    // NOTE: perf, whole units are rounded by `until` itself, `total` would do the calendar math again.
    result =
      (float
        ? start.until(end).total({ unit: temporalUnit, relativeTo: start })
        : start.until(end, {
            largestUnit: temporalUnit,
            smallestUnit: temporalUnit,
            roundingMode: "trunc",
          })[`${temporalUnit}s`]) / (unit === "q" ? 3 : 1);
  } else if (exact) {
    // NOTE: Time units (and a missing or unknown unit, milliseconds) are exact time, no Temporal needed.
    result = (instance.$epoch - other.$epoch) / ((unit && lengths[unit]) || 1);
  } else if (unit === "M" || unit === "q" || unit === "y") {
    result = monthDiff(instance, other) / (unit === "M" ? 1 : unit === "q" ? 3 : 12);
  } else {
    result =
      (instance.$epoch -
        other.$epoch -
        (unit === "d" || unit === "w" ? (other.utcOffset() - instance.utcOffset()) * 6e4 : 0)) /
      ((unit && lengths[unit]) || 1);
  }

  return (float ? result : Math.trunc(result)) + 0;
};

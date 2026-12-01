import type { ante } from "./index.js";
import { lengths, shortUnit } from "./internal.js";
import { valueOfAdd } from "./manipulate.js";

/**
 * The Temporal unit each short unit is measured in, the quarter is measured in months.
 */
const temporalUnits: Partial<Record<ante.Unit.Short, Temporal.DateUnit | Temporal.TimeUnit>> = {
  ms: "millisecond",
  s: "second",
  m: "minute",
  h: "hour",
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
const monthDiff = (a: ante.Ante, b: ante.Ante): number => {
  if (a.D < b.D) return -monthDiff(b, a);

  const whole = (b.y - a.y) * 12 + (b.M - a.M);
  const anchorOf = (months: number) => valueOfAdd(a, months, "M");
  const anchor = anchorOf(whole);
  const behind = b.$epoch < anchor;
  const anchor2 = anchorOf(whole + (behind ? -1 : 1));

  return -(whole + (b.$epoch - anchor) / (behind ? anchor - anchor2 : anchor2 - anchor)) + 0;
};

/**
 * The difference between two instances in a unit, see `Ante#diff`.
 *
 * NOTE: `other` must be in the time zone of `instance`.
 */
export const diff = (
  instance: ante.Ante,
  other: ante.Ante,
  uglyUnit?: ante.Unit,
  options?: boolean | ante.DiffOptions
): number => {
  const { float, exact } = typeof options === "object" ? options : { float: options };
  const unit = uglyUnit && shortUnit(uglyUnit);
  let result: number;

  if (!instance.$valid || !other.$valid) return NaN;

  if (exact) {
    const temporalUnit = (unit && temporalUnits[unit]) || "millisecond";
    // NOTE: Both are valid, so both are built.
    const start = <Temporal.ZonedDateTime>other.$Temporal;

    result =
      start
        .until(<Temporal.ZonedDateTime>instance.$Temporal, { largestUnit: temporalUnit })
        .total({ unit: temporalUnit, relativeTo: start }) / (unit === "q" ? 3 : 1);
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

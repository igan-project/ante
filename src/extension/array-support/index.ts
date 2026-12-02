import { type yuga as yugaType, yuga } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    interface ExpandableParsable {
      /**
       * The wall-clock values `[year, month, date, hour, minute, second, millisecond]`, the same
       * order as the `Date` constructor's arguments (the month is 0-indexed), read in the
       * instance's time zone. Missing values are the start (`[2024, 4]` is May 1st), `[]` is now.
       *
       * Available with `yugajs/extension/array-support`.
       */
      array: readonly number[];
    }
  }
}

/**
 * The wall clock `[year, month, date, hour, minute, second, millisecond]` (overflowing values
 * carry, `month: 13` is January of the next year) as a `PlainDateTime`, `undefined` when it is
 * invalid or out of its range. Used by object-support too.
 *
 * NOTE: The wall clock is normalized as the UTC fields of a `Date`, which reads years 0-99 as
 * written with `setUTCFullYear` (the constructor and `Date.UTC` read them as 19xx). A time zone
 * then reads the `PlainDateTime`, it knows its offsets and gaps.
 */
export const wallToDateTime = (wall: readonly number[]): Temporal.PlainDateTime | undefined => {
  const date = new Date(0);

  date.setUTCFullYear(wall[0]!, wall[1], wall[2]);

  if (date.setUTCHours(wall[3]!, wall[4], wall[5], wall[6]) !== date.getTime()) return undefined;

  try {
    return new Temporal.PlainDateTime(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds()
    );
  } catch {
    // NOTE: The edges of the range of dates.
    return undefined;
  }
};

/**
 * Adds arrays of wall-clock values as parsables, Day.js's `arraySupport` plugin.
 *
 * NOTE: Years 0-99 stay as written (`[50, 0, 1]` is the year 50), Day.js reads them as 1950, the
 * same as the `Date` constructor. A single value (`[2024]`) is January 1st of the year, the same as
 * the string `"2024"`.
 */
export const arraySupport: yugaType.Extension<void> = () => {
  const previous = yuga.$.parse;

  yuga.$.parse = function (this: yugaType.Utils, config, timeZone) {
    const { parsable } = config;

    if (!Array.isArray(parsable)) return previous.call(this, config, timeZone);
    // NOTE: An empty array is now, the same as `undefined`.
    if (!parsable.length) return previous.call(this, { ...config, parsable: undefined }, timeZone);

    // NOTE: Missing values are the start, a value that is there but `undefined` is invalid.
    const wall = [0, 0, 1, 0, 0, 0, 0].map((start, index) =>
      index < parsable.length ? <number>parsable[index] : start
    );
    const date = wallToDateTime(wall);

    return date ? previous.call(this, { ...config, parsable: date }, timeZone) : NaN;
  };
};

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
 * The length of 400 years, the Gregorian calendar repeats every cycle.
 */
const cycle = 12_622_780_800_000;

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

    // NOTE: Overflowing values (`month: 13`) are normalized as the wall clock of UTC, which `Date`
    // reads the same in every time zone, years 0-99 take a detour as `Date.UTC` reads them as 19xx.
    // The time zone then reads it as a `PlainDateTime`, it knows its offsets and gaps.
    const [year] = <[number]>parsable;
    const short = year > -1 && year < 100;
    const epoch =
      Date.UTC(short ? Math.trunc(year) + 400 : year, ...(<number[]>parsable.slice(1, 7))) -
      (short ? cycle : 0);

    if (epoch !== epoch) return NaN;

    const date = new Date(epoch);

    try {
      return previous.call(
        this,
        {
          ...config,
          parsable: new Temporal.PlainDateTime(
            date.getUTCFullYear(),
            date.getUTCMonth() + 1,
            date.getUTCDate(),
            date.getUTCHours(),
            date.getUTCMinutes(),
            date.getUTCSeconds(),
            date.getUTCMilliseconds()
          ),
        },
        timeZone
      );
    } catch {
      // NOTE: The edges of the range of dates.
      return NaN;
    }
  };
};

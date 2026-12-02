import { Yuga, type yuga as yugaType, yuga } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    /**
     * Values by unit, in the order they are applied. Inside a parsed object `day` and `d` are the
     * date of the month (`date` and `D` too), as in Day.js.
     */
    type UnitValues = Partial<Record<yuga.Unit, number>>;

    interface ExpandableParsable {
      /**
       * A plain object of values by unit (`{ year: 2024, month: 4, date: 15, hour: 10 }`), read in
       * the instance's time zone. Missing parts are the start, except that the ones above the
       * greatest unit given are the current ones (`{ hour: 10 }` is today at 10:00). `{}` is now.
       *
       * Available with `yugajs/extension/object-support`.
       */
      object: yuga.UnitValues;
    }

    interface Yuga {
      /**
       * Sets several units in the order of the object's keys.
       *
       * Available with `yugajs/extension/object-support`.
       */
      set(values: UnitValues): yuga.Yuga;

      /**
       * Adds several units in the order of the object's keys (`{ months: 1, days: 1 }` and `{ days:
       * 1, months: 1 }` differ on January 30th).
       *
       * Available with `yugajs/extension/object-support`.
       */
      add(values: UnitValues): yuga.Yuga;

      /**
       * Subtracts several units in the order of the object's keys.
       *
       * Available with `yugajs/extension/object-support`.
       */
      subtract(values: UnitValues): yuga.Yuga;
    }
  }
}

/**
 * The length of 400 years, the Gregorian calendar repeats every cycle.
 */
const cycle = 12_622_780_800_000;

/**
 * The names Day.js's `prettyUnit` knows, any other is lowercase and singular (`Years` is `year`).
 */
const names: Record<string, string> = {
  __proto__: null as never,
  M: "month",
  y: "year",
  w: "week",
  d: "day",
  D: "day",
  h: "hour",
  m: "minute",
  s: "second",
  ms: "millisecond",
  Q: "quarter",
};

/**
 * The same as Day.js: plain objects only, `Temporal` values, dates and instances aren't.
 */
const isObject = (value: unknown): value is yugaType.UnitValues =>
  typeof value === "object" && value !== null && value.constructor?.name === "Object";

/**
 * Applies a method for each key of the object in order, on the result of the previous one.
 */
const each = (
  that: yugaType.Yuga,
  values: yugaType.UnitValues,
  apply: (instance: yugaType.Yuga, value: number, unit: yugaType.Unit) => yugaType.Yuga,
  sign: 1 | -1
): yugaType.Yuga => {
  let chain = that;

  for (const key of <yugaType.Unit[]>Object.keys(values)) {
    chain = apply(chain, values[key]! * sign, key);
  }

  return chain;
};

/**
 * Adds plain objects of values by unit: as parsables, and for `set`, `add` and `subtract`. Day.js's
 * `objectSupport` plugin.
 *
 * NOTE: Inside a parsed object `day` is the date of the month, while `set({ day })` is the weekday,
 * the same as Day.js. Years 0-99 stay as written, Day.js reads them as 19xx (but `year: 0` is the
 * current year, also the same).
 */
export const objectSupport: yugaType.Extension<void> = () => {
  const previousParse = yuga.$.parse;
  const { set, add, subtract } = Yuga.prototype;

  yuga.$.parse = function (this: yugaType.Utils, config, timeZone) {
    const { parsable } = config;

    if (!isObject(parsable)) return previousParse.call(this, config, timeZone);

    const keys = Object.keys(parsable);

    // NOTE: An empty object is now, the same as `undefined`.
    if (!keys.length) return previousParse.call(this, { ...config, parsable: undefined }, timeZone);

    const values: Record<string, number | undefined> = {};

    for (const key of keys) {
      const name = names[key] ?? key.toLowerCase().replace(/s$/, "");

      values[name === "date" ? "day" : name] = (<Record<string, number>>parsable)[key];
    }

    // NOTE: The same quirks as Day.js: the current values come from the instance's time zone, and
    // falsy values are missing (`year: 0` is the current year), the date and month depend on each
    // other.
    const now = (): yugaType.Yuga => Yuga.create(Date.now(), timeZone);
    const { year, month, day } = values;
    const y = year || now().year();
    const M = month! >= 0 ? month! : !year && !day ? now().month() : 0;
    const d = day || (!year && !(month! >= 0) ? now().date() : 1);
    // NOTE: Overflowing values (`month: 13`) are normalized as the wall clock of UTC, which `Date`
    // reads the same in every time zone, years 0-99 take a detour as `Date.UTC` reads them as 19xx.
    // The time zone then reads it as a `PlainDateTime`, it knows its offsets and gaps.
    const short = y > -1 && y < 100;
    const epoch =
      Date.UTC(
        short ? Math.trunc(y) + 400 : y,
        M,
        d,
        values["hour"] || 0,
        values["minute"] || 0,
        values["second"] || 0,
        values["millisecond"] || 0
      ) - (short ? cycle : 0);

    if (epoch !== epoch) return NaN;

    const date = new Date(epoch);

    try {
      return previousParse.call(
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

  // NOTE: perf, the methods only check for an object first and delegate to the ones installed
  // before (a duration extension wraps `add` and `subtract` the same way).
  Object.assign(Yuga.prototype, {
    set(this: yugaType.Yuga, unit: yugaType.Unit | yugaType.UnitValues, value?: number) {
      return isObject(unit)
        ? each(this, unit, (instance, number, key) => set.call(instance, key, number), 1)
        : set.call(this, unit, value!);
    },
    add(this: yugaType.Yuga, value: number | yugaType.UnitValues, unit?: yugaType.Unit) {
      return isObject(value)
        ? each(this, value, (instance, number, key) => add.call(instance, number, key), 1)
        : add.call(this, value, unit);
    },
    subtract(this: yugaType.Yuga, value: number | yugaType.UnitValues, unit?: yugaType.Unit) {
      // NOTE: Day.js adds the negated values, `subtract` of a number is the same.
      return isObject(value)
        ? each(this, value, (instance, number, key) => add.call(instance, number, key), -1)
        : subtract.call(this, value, unit);
    },
  });
};

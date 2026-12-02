import type { yuga as core } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    interface Yuga {
      /**
       * An alias of `millisecond()`.
       */
      milliseconds(): number;
      milliseconds(value: number): yuga.Yuga;
      /**
       * An alias of `second()`.
       */
      seconds(): number;
      seconds(value: number): yuga.Yuga;
      /**
       * An alias of `minute()`.
       */
      minutes(): number;
      minutes(value: number): yuga.Yuga;
      /**
       * An alias of `hour()`.
       */
      hours(): number;
      hours(value: number): yuga.Yuga;
      /**
       * An alias of `day()`, the day of the week.
       */
      days(): number;
      days(value: number): yuga.Yuga;
      /**
       * An alias of `week()`.
       */
      weeks(): number;
      weeks(value: number): yuga.Yuga;
      /**
       * An alias of `isoWeek()`, the ISO week of the year.
       */
      isoWeeks(): number;
      isoWeeks(value: number): yuga.Yuga;
      /**
       * An alias of `month()`.
       */
      months(): number;
      months(value: number): yuga.Yuga;
      /**
       * An alias of `quarter()`.
       */
      quarters(): number;
      quarters(value: number): yuga.Yuga;
      /**
       * An alias of `year()`.
       */
      years(): number;
      years(value: number): yuga.Yuga;
      /**
       * An alias of `date()`, the day of the month.
       */
      dates(): number;
      dates(value: number): yuga.Yuga;
    }
  }
}

// NOTE: `isoWeeks` aliases `week`, core's ISO week, which is also what `isoWeek` of
// `yugajs/extension/weeks` is. It then works without that extension, and without importing it (a
// `yugajs/extension/*` import would load a second copy of core).
const aliases = {
  milliseconds: "millisecond",
  seconds: "second",
  minutes: "minute",
  hours: "hour",
  days: "day",
  weeks: "week",
  isoWeeks: "week",
  months: "month",
  quarters: "quarter",
  years: "year",
  dates: "date",
} as const;

/**
 * Adds the plural getters and setters, aliases of the singular ones (Day.js's `pluralGetSet`
 * plugin). `yugajs/extension/plural-get-set`.
 */
export const pluralGetSet: core.Extension<undefined> = (_, Yuga) => {
  const proto = Yuga.prototype as unknown as Record<string, unknown>;

  for (const [plural, singular] of Object.entries(aliases)) proto[plural] = proto[singular];
};

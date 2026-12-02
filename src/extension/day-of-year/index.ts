import type { yuga as core } from "yugajs";

type Instance = core.Yuga;

declare module "yugajs" {
  export namespace yuga {
    interface Yuga {
      /**
       * The day of the year in the instance's time zone, 1 to 366 (Day.js's `dayOfYear` plugin).
       * The setter moves to that day of the year, the same as `add(n - dayOfYear(), "day")`.
       */
      dayOfYear(): number;
      dayOfYear(value: number): yuga.Yuga;
    }
  }
}

/**
 * Adds `dayOfYear()` and its setter. `yugajs/extension/day-of-year`.
 */
export const dayOfYear: core.Extension<undefined> = (_, Yuga) => {
  Yuga.prototype.dayOfYear = function (this: Instance, value?: number): number | Instance {
    const { y, M, D } = this;
    // NOTE: perf, from the cached date fields with UTC date math (no DST, every day is 864e5 ms)
    // instead of building the `startOf` instances. `setUTCFullYear` because `Date.UTC` maps the
    // years 0-99 to 19xx.
    const date = new Date(0);
    const first = new Date(0);

    date.setUTCFullYear(y, M, D);
    first.setUTCFullYear(y, 0, 1);

    const day = Math.round((date.getTime() - first.getTime()) / 864e5) + 1;

    return value == null ? day : this.add(value - day, "day");
  } as Instance["dayOfYear"];
};

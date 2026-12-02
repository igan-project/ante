import { dayOfYear, daysInYear, isUndefined, weekYearOf } from "../../internal.js";
import { en, locales } from "../../locale.js";
import type { yuga as yugaType } from "yugajs";

type Instance = yugaType.Yuga;

declare module "yugajs" {
  export namespace yuga {
    interface Yuga {
      /**
       * The day of the week by the locale's `weekStart`, 0 is the first day of the locale's week
       * (Sunday in `en`, Monday in `en-gb`). The setter moves within the week the same as
       * `day(n)`.
       */
      weekday(): number;
      weekday(value: number): yuga.Yuga;

      /**
       * The ISO day of the week, Monday is 1 and Sunday is 7. The setter moves within the Monday to
       * Sunday week.
       */
      isoWeekday(): number;
      isoWeekday(value: number): yuga.Yuga;

      /**
       * The ISO week of the year, an alias of `week()` for Day.js code.
       */
      isoWeek(): number;
      isoWeek(value: number): yuga.Yuga;

      /**
       * The year the ISO week belongs to (December 30th 2024 is in 2025).
       */
      isoWeekYear(): number;

      /**
       * The year the week belongs to by the locale's `weekStart` and `yearStart`.
       */
      weekYear(): number;

      /**
       * The number of ISO weeks in the year, 52 or 53.
       */
      isoWeeksInYear(): 52 | 53;
    }
  }
}

/**
 * The week fields of the instance's locale.
 */
const weekFields = ({ $locale }: Instance): [weekStart: number, yearStart: number] => {
  const { weekStart, yearStart } = locales[$locale] ?? en;

  return [weekStart ?? 0, yearStart ?? 1];
};

/**
 * Week getters and setters from Day.js's `weekday`, `isoWeek`, `weekYear` and `isoWeeksInYear`
 * plugins. `yugajs/extension/weeks`.
 */
export const weeks: yugaType.Extension<undefined> = (_, Yuga) => {
  const { prototype } = Yuga;

  prototype.weekday = function (this: Instance, value?: number): number | Instance {
    const weekday = (this.d - weekFields(this)[0] + 7) % 7;

    return isUndefined(value) ? weekday : this.add(value - weekday, "day");
  } as Instance["weekday"];

  prototype.isoWeekday = function (this: Instance, value?: number): number | Instance {
    // NOTE: Invalid is `NaN` (Day.js's `day() || 7` reads it as Sunday).
    const weekday = this.d || (this.$valid ? 7 : NaN);

    return isUndefined(value) ? weekday : this.add(value - weekday, "day");
  } as Instance["isoWeekday"];

  prototype.isoWeek = function (this: Instance, value?: number): number | Instance {
    return isUndefined(value) ? this.week() : this.week(value);
  } as Instance["isoWeek"];

  prototype.isoWeekYear = function (this: Instance): number {
    return weekYearOf(this, 1, 4);
  };

  prototype.weekYear = function (this: Instance): number {
    return weekYearOf(this, ...weekFields(this));
  };

  prototype.isoWeeksInYear = function (this: Instance): 52 | 53 {
    // NOTE: A year has 53 ISO weeks when it ends on a Thursday, or on a Friday in a leap year.
    const last = (this.d + daysInYear(this.y) - dayOfYear(this)) % 7;

    return last === 4 || (last === 5 && daysInYear(this.y) === 366) ? 53 : 52;
  } as Instance["isoWeeksInYear"];
};

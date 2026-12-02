import "@igan/ante";

declare module "@igan/ante" {
  export namespace ante {
    /**
     * A locale, the same shape as Day.js's locale objects (the parts `format` uses).
     *
     * Locales are built out of `Intl` for any BCP 47 tag, `en` is built in. Optional names fall
     * back to slicing the long ones, the same as Day.js (`"Jan"`, `"Sun"`, `"Su"`).
     */
    export interface Locale {
      /**
       * The lowercase name the locale is registered under (`"en"`, `"en-gb"`).
       */
      name: string;

      /**
       * Month names, January first (`MMMM`).
       */
      months: readonly string[];

      /**
       * Short month names (`MMM`), the first 3 letters of `months` by default.
       */
      monthsShort?: readonly string[];

      /**
       * Weekday names, Sunday first (`dddd`).
       */
      weekdays: readonly string[];

      /**
       * Short weekday names (`ddd`), the first 3 letters of `weekdays` by default.
       */
      weekdaysShort?: readonly string[];

      /**
       * Minimal weekday names (`dd`), the first 2 letters of `weekdays` by default.
       */
      weekdaysMin?: readonly string[];

      /**
       * The first day of the week, 0 is Sunday (the default) and 6 is Saturday.
       */
      weekStart?: number;

      /**
       * The days of the new year its first week needs (`w`), 1 (the week of January 1st) by
       * default. ISO weeks need 4 (the week of January 4th).
       *
       * NOTE: Day.js's `yearStart` (`weekOfYear` plugin), Moment.js's `7 + dow - doy`.
       */
      yearStart?: number;

      /**
       * The meridiem of an hour (`A`, and `a` when `isLowercase`), `"AM"` / `"PM"` by default.
       */
      meridiem?: (hour: number, minute: number, isLowercase: boolean) => string;

      /**
       * The ordinal of a number (`Do`), `"1st"` in English.
       *
       * NOTE: Day.js's `en` wraps it in brackets (`"[1st]"`), those are removed when formatting.
       */
      ordinal: (number: number, token?: string) => string | number;

      /**
       * What invalid instances format to, `"Invalid Date"` by default.
       */
      invalidDate?: string;
    }
  }
}

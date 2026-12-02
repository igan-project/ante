import { yuga } from "yugajs";
import { localizedFormat, templateFor } from "yugajs/extension/localized-format";

declare module "yugajs" {
  export namespace yuga {
    /**
     * A locale's data, Day.js's `localeData` object.
     */
    export interface LocaleData {
      /**
       * The month names, January first. With an instance, that instance's month name (`MMMM`).
       */
      months(): string[];
      months(instance: yuga.Yuga): string;

      /**
       * The short month names. With an instance, that instance's short month name (`MMM`).
       */
      monthsShort(): string[];
      monthsShort(instance: yuga.Yuga): string;

      /**
       * The weekday names, Sunday first. With an instance, that instance's weekday name (`dddd`).
       */
      weekdays(): string[];
      weekdays(instance: yuga.Yuga): string;

      /**
       * The short weekday names. With an instance, that instance's short weekday name (`ddd`).
       */
      weekdaysShort(): string[];
      weekdaysShort(instance: yuga.Yuga): string;

      /**
       * The minimal weekday names. With an instance, that instance's minimal weekday name (`dd`).
       */
      weekdaysMin(): string[];
      weekdaysMin(instance: yuga.Yuga): string;

      /**
       * The first day of the week, 0 is Sunday.
       */
      firstDayOfWeek(): number;

      /**
       * The template of a localized format (`"LT"`, `"LTS"`, `"L"`, `"LL"`, `"LLL"`, `"LLLL"`, and
       * their short forms), `undefined` for any other token.
       */
      longDateFormat(token: string): string | undefined;

      /**
       * The meridiem of an hour (`"AM"` / `"PM"` by default).
       */
      meridiem(hour: number, minute: number, isLowercase: boolean): string;

      /**
       * The ordinal of a number (`"1st"` in English).
       */
      ordinal(number: number, token?: string): string | number;
    }

    interface Yuga {
      /**
       * The data of the instance's locale: names, first day of the week, formats, meridiem and
       * ordinal. `months(instance)` and its siblings return the name for that instance.
       *
       * Available with `yugajs/extension/locale-data`.
       */
      localeData(): yuga.LocaleData;
    }
  }
}

/**
 * The names of a list, the locale's own or the long ones cut to a length (Day.js's `getShort`).
 * Always a copy.
 */
const namesOf = (
  locale: yuga.Locale,
  own: "monthsShort" | "weekdaysShort" | "weekdaysMin" | undefined,
  long: "months" | "weekdays",
  length: number
): string[] =>
  own && locale[own]
    ? [...locale[own]]
    : locale[long].map((name) => (own ? name.slice(0, length) : name));

/**
 * Day.js's `localeData` instance method. Also installs `yugajs/extension/localized-format`, for
 * `longDateFormat`.
 *
 * ```ts
 * import { localeDataExtension } from "yugajs/extension/locale-data";
 *
 * yuga.extend(localeDataExtension);
 * yuga("2024-05-15").locale("fr").localeData().months(); // ["janvier", …]
 * ```
 */
export const localeDataExtension: yuga.Extension<undefined> = (_, Yuga) => {
  yuga.extend(localizedFormat);

  Yuga.prototype.localeData = function (this: yuga.Yuga): yuga.LocaleData {
    const locale = yuga.locales[this.locale()] ?? yuga.en;

    return {
      months: <yuga.LocaleData["months"]>(
        ((instance?: yuga.Yuga) =>
          instance ? instance.format("MMMM") : namesOf(locale, undefined, "months", 0))
      ),
      monthsShort: <yuga.LocaleData["monthsShort"]>(
        ((instance?: yuga.Yuga) =>
          instance ? instance.format("MMM") : namesOf(locale, "monthsShort", "months", 3))
      ),
      weekdays: <yuga.LocaleData["weekdays"]>(
        ((instance?: yuga.Yuga) =>
          instance ? instance.format("dddd") : namesOf(locale, undefined, "weekdays", 0))
      ),
      weekdaysShort: <yuga.LocaleData["weekdaysShort"]>(
        ((instance?: yuga.Yuga) =>
          instance ? instance.format("ddd") : namesOf(locale, "weekdaysShort", "weekdays", 3))
      ),
      weekdaysMin: <yuga.LocaleData["weekdaysMin"]>(
        ((instance?: yuga.Yuga) =>
          instance ? instance.format("dd") : namesOf(locale, "weekdaysMin", "weekdays", 2))
      ),
      firstDayOfWeek: () => locale.weekStart ?? 0,
      longDateFormat: (token) =>
        /^(LTS?|L{1,4})$/i.test(token) ? templateFor(locale, token) : undefined,
      meridiem: (hour, minute, isLowercase) => {
        const period = hour < 12 ? "AM" : "PM";

        return locale.meridiem
          ? locale.meridiem(hour, minute, isLowercase)
          : isLowercase
            ? period.toLowerCase()
            : period;
      },
      ordinal: (number, token) => locale.ordinal(number, token),
    };
  };
};

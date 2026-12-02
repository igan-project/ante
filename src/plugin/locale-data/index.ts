import type { yuga as yugaType } from "yugajs";
import { localeDataExtension } from "yugajs/extension/locale-data";

declare module "yugajs" {
  export namespace yuga {
    export interface Factory {
      /**
       * The data of the global locale (Day.js's `localeData`). Its `months()` and siblings ignore
       * an instance and return the list of names.
       */
      localeData(): LocaleData;

      /**
       * The month names of the global locale, January first.
       */
      months(): string[];

      /**
       * The short month names of the global locale.
       */
      monthsShort(): string[];

      /**
       * The weekday names of the global locale, Sunday first, or starting on the locale's first day
       * of the week with `localeOrder`.
       */
      weekdays(localeOrder?: boolean): string[];

      /**
       * The short weekday names of the global locale (see `weekdays`).
       */
      weekdaysShort(localeOrder?: boolean): string[];

      /**
       * The minimal weekday names of the global locale (see `weekdays`).
       */
      weekdaysMin(localeOrder?: boolean): string[];

      /**
       * Merges a partial locale into a loaded locale (a locale already used, registered, or `en`),
       * so instances in it (new or existing) see the change, and returns it. Does nothing (and
       * returns `undefined`) for a locale that isn't loaded, the same as Day.js.
       *
       * Objects (`formats`) are merged, anything else is replaced. Names of `Intl` locales are
       * replaced too, with plain properties.
       *
       * ```ts
       * yuga.updateLocale("en", { months: ["Jan.", "Feb.", …] });
       * ```
       */
      updateLocale(name: string, partial: Partial<Locale>): Locale | undefined;
    }
  }
}

/**
 * Day.js's `localeData` and `updateLocale` plugins: the global locale's data and names
 * (`yuga.localeData()`, `yuga.months()`, `yuga.weekdays()`…), and `yuga.updateLocale`. Also
 * installs `yugajs/extension/locale-data`, the `.localeData()` instance method.
 *
 * ```ts
 * import { localeData } from "yugajs/plugin/locale-data";
 *
 * yuga.plug(localeData);
 * yuga.weekdays(true); // ["Sunday", …] (starting on the locale's first day)
 * ```
 */
export const localeData: yugaType.Plugin<undefined> = (_, yuga) => {
  yuga.extend(localeDataExtension);

  const data = () => yuga().localeData();

  // NOTE: Day.js's static methods ignore their arguments (an instance), unlike the instance's ones.
  yuga.localeData = () => {
    const { firstDayOfWeek, longDateFormat, meridiem, ordinal } = data();

    return {
      firstDayOfWeek,
      longDateFormat,
      meridiem,
      ordinal,
      months: <yugaType.LocaleData["months"]>(() => yuga.months()),
      monthsShort: <yugaType.LocaleData["monthsShort"]>(() => yuga.monthsShort()),
      weekdays: <yugaType.LocaleData["weekdays"]>(() => yuga.weekdays()),
      weekdaysShort: <yugaType.LocaleData["weekdaysShort"]>(() => yuga.weekdaysShort()),
      weekdaysMin: <yugaType.LocaleData["weekdaysMin"]>(() => yuga.weekdaysMin()),
    };
  };

  yuga.months = () => data().months();

  yuga.monthsShort = () => data().monthsShort();

  /**
   * The weekday names, rotated to start on the locale's first day with `localeOrder`.
   */
  const weekdaysOf = (key: "weekdays" | "weekdaysShort" | "weekdaysMin", localeOrder?: boolean) => {
    const { [key]: names, firstDayOfWeek } = data();
    const list = names();

    return localeOrder ? list.map((__, index) => list[(index + firstDayOfWeek()) % 7]!) : list;
  };

  yuga.weekdays = (localeOrder) => weekdaysOf("weekdays", localeOrder);

  yuga.weekdaysShort = (localeOrder) => weekdaysOf("weekdaysShort", localeOrder);

  yuga.weekdaysMin = (localeOrder) => weekdaysOf("weekdaysMin", localeOrder);

  yuga.updateLocale = (name, partial) => {
    const locale = yuga.locales[name.toLowerCase()];

    if (!locale) return undefined;

    for (const [key, value] of Object.entries(partial)) {
      const own = (<Record<string, unknown>>(<unknown>locale))[key];

      // NOTE: `Intl` locales' names are getters on the locale (replaced by plain properties on
      // their first read), assigning to them throws, so every key is defined. A merged object is a
      // new one, so caches keyed by it (`formats`) start over.
      Object.defineProperty(locale, key, {
        value:
          own &&
          value &&
          typeof own === "object" &&
          typeof value === "object" &&
          !Array.isArray(own)
            ? { ...own, ...value }
            : value,
        writable: true,
        configurable: true,
        enumerable: true,
      });

      // NOTE: The month names used in a date (Russian's genitive) are `Intl`'s, new standalone names
      // are used there too.
      if ((key === "months" || key === "monthsShort") && `$${key}` in locale) {
        Object.defineProperty(locale, `$${key}`, { value: undefined, writable: true });
      }
    }

    return locale;
  };
};

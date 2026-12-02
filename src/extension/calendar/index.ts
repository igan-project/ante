import { Yuga, yuga } from "yugajs";
import { localizedFormat } from "yugajs/extension/localized-format";

declare module "yugajs" {
  export namespace yuga {
    export interface Locale {
      /**
       * The formats of `calendar()`, the same as Day.js's locales' `calendar`. They win over the
       * words built from `Intl`.
       *
       * Available with `yugajs/extension/calendar`.
       */
      calendar?: CalendarFormats;
    }

    export interface Yuga {
      /**
       * The instance in calendar words relative to a reference time (`"Today at 10:20 AM"`, `"Last
       * Monday at 9:00 AM"`, `"05/15/2024"`), Day.js's `calendar` plugin. The bucket is the day
       * difference from the start of the reference's day, in the instance's time zone.
       *
       * @param referenceTime - What to compare with, now by default.
       * @param formats - The format of each bucket, a template or a function; they win over the
       *   locale's.
       */
      calendar(referenceTime?: yuga.Parsable, formats?: CalendarFormats): string;
    }
  }
}

/**
 * A format of a bucket: a template, or a function that gets now and has the instance as `this` and
 * returns the text.
 */
export type CalendarFormat = string | ((this: yuga.Yuga, now: yuga.Yuga) => string);

/**
 * The format of each bucket: `lastDay` (yesterday), `sameDay`, `nextDay`, `nextWeek` (2 to 6 days
 * ahead), `lastWeek` (2 to 6 days back) and `sameElse` (anything farther).
 */
export interface CalendarFormats {
  lastDay?: CalendarFormat;
  sameDay?: CalendarFormat;
  nextDay?: CalendarFormat;
  nextWeek?: CalendarFormat;
  lastWeek?: CalendarFormat;
  sameElse?: CalendarFormat;
}

type Bucket = keyof CalendarFormats;

/**
 * Day.js's English formats, used by `en` and by locales `Intl` can't build.
 */
const english: Record<Bucket, string> = {
  lastDay: "[Yesterday at] h:mm A",
  sameDay: "[Today at] h:mm A",
  nextDay: "[Tomorrow at] h:mm A",
  nextWeek: "dddd [at] h:mm A",
  lastWeek: "[Last] dddd [at] h:mm A",
  sameElse: "MM/DD/YYYY",
};

/**
 * The day offset of the buckets `Intl.RelativeTimeFormat` has a word for.
 */
const offsets: Partial<Record<Bucket, number>> = { lastDay: -1, sameDay: 0, nextDay: 1 };

// NOTE: perf, building `Intl` formatters is slow, they're built on first use and cached per locale.
const formatters: Record<string, Intl.RelativeTimeFormat | null> = Object.create(null);

const rtfOf = (name: string): Intl.RelativeTimeFormat | null => {
  if (!(name in formatters)) {
    try {
      formatters[name] = new Intl.RelativeTimeFormat(name, { numeric: "auto" });
    } catch {
      // NOTE: Names `Intl` rejects (a custom locale's "x_y") use English, the same as Day.js.
      formatters[name] = null;
    }
  }

  return formatters[name]!;
};

/**
 * Adds `calendar(referenceTime?, formats?)`, Day.js's `calendar` plugin.
 *
 * - `en` has Day.js's templates exactly, with no need for localized formats.
 * - A locale with a `calendar` object uses it. Any other locale is built from `Intl`: "today",
 *   "tomorrow" and "yesterday" from `Intl.RelativeTimeFormat` (`numeric: "auto"`, capitalized), the
 *   weekday name for the days around, each followed by the locale's `LT`, and `L` for anything
 *   farther. It reads less naturally than Day.js's hand-written locale files, `Intl` has no "at" or
 *   "Last". These use `yugajs/extension/localized-format`, installed along with this one.
 *
 * ```ts
 * import { calendar } from "yugajs/extension/calendar";
 *
 * yuga.extend(calendar);
 * yuga("2024-05-15T10:20").calendar("2024-05-14"); // "Tomorrow at 10:20 AM"
 * ```
 */
export const calendar: yuga.Extension<void> = () => {
  // NOTE: Installs once, only the words built from `Intl` need it.
  yuga.extend(localizedFormat);

  (<yuga.Mutable>Yuga.prototype).calendar = function (referenceTime, formats) {
    // NOTE: The reference is read in the instance's zone, the day it starts is the one compared.
    // A falsy reference is now, the same as Day.js's `referenceTime || undefined`.
    const reference = yuga(referenceTime || undefined);
    const start = Yuga.create(reference.$epoch, this.$zone, undefined, this.$locale).startOf("day");
    const diff = this.diff(start, "day", true);
    // oxlint-disable-next-line no-nested-ternary -- the same chain as Day.js
    const bucket: Bucket =
      diff < -6
        ? "sameElse"
        : diff < -1
          ? "lastWeek"
          : diff < 0
            ? "lastDay"
            : diff < 1
              ? "sameDay"
              : diff < 2
                ? "nextDay"
                : diff < 7
                  ? "nextWeek"
                  : "sameElse";
    const locale = yuga.locales[this.$locale] ?? yuga.en;
    const own = (formats ?? locale.calendar)?.[bucket];

    if (typeof own === "function") return own.call(this, yuga());
    if (own !== undefined) return this.format(own);

    const rtf = locale.name === "en" ? null : rtfOf(locale.name);

    if (!rtf) return this.format(english[bucket]);
    if (bucket === "sameElse") return this.format("L");

    const time = this.format("LT");

    if (bucket === "nextWeek" || bucket === "lastWeek") return `${this.format("dddd")} ${time}`;

    const word = rtf.format(offsets[bucket]!, "day");

    return `${word.charAt(0).toLocaleUpperCase(locale.name)}${word.slice(1)} ${time}`;
  };
};

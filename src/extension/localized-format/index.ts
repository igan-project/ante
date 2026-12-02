import { yuga } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    interface Locale {
      /**
       * The templates of the localized formats (`LT`, `LTS`, `L`, `LL`, `LLL`, `LLLL`), the same as
       * Day.js's locales' `formats`. They win over the ones derived from `Intl`. A short form (`l`,
       * `ll`, `lll`, `llll`) is its long one with shorter names (`MMM`, `ddd`) and numbers (`M`,
       * `D`), unless it has a template of its own.
       *
       * Available with `yugajs/extension/localized-format`.
       */
      formats?: Partial<Record<string, string>>;
    }
  }
}

type Formats = Record<string, string>;

/**
 * Day.js's `en` templates.
 */
const english: Formats = {
  LT: "h:mm A",
  LTS: "h:mm:ss A",
  L: "MM/DD/YYYY",
  LL: "MMMM D, YYYY",
  LLL: "MMMM D, YYYY h:mm A",
  LLLL: "dddd, MMMM D, YYYY h:mm A",
};

/**
 * The `Intl` styles of each long token: the date's, then the time's.
 */
const styles: Record<
  string,
  [Intl.DateTimeFormatOptions["dateStyle"], Intl.DateTimeFormatOptions["timeStyle"]]
> = {
  LT: [undefined, "short"],
  LTS: [undefined, "medium"],
  L: ["short", undefined],
  LL: ["long", undefined],
  LLL: ["long", "short"],
  LLLL: ["full", "short"],
};

/**
 * A moment with one digit wherever there can be (March 5th, 9:07:03), so padded parts are found.
 */
const sample = new Date(2000, 2, 5, 9, 7, 3);

/**
 * The templates derived from `Intl`, by locale name.
 */
const derived: Record<string, Formats> = Object.create(null);

/**
 * A template out of the parts of `Intl`'s format, in the locale's order.
 *
 * NOTE: Years are 4 digits (`YYYY`) even where `dateStyle: "short"` has 2, the same as Day.js's
 * `L`. Text with letters is bracketed, so it isn't read as tokens.
 */
const derive = (name: string, token: string): string => {
  const [dateStyle, timeStyle] = styles[token]!;
  const parts = new Intl.DateTimeFormat(name, { dateStyle, timeStyle }).formatToParts(sample);
  const hours12 = parts.some(({ type }) => type === "dayPeriod");

  return parts
    .map(({ type, value }) => {
      const padded = value.length > 1;

      switch (type) {
        case "year":
          return "YYYY";
        case "month":
          // NOTE: Month names that are numbers (Japanese's "5") are the number.
          return dateStyle === "short" || /\d/.test(value) ? (padded ? "MM" : "M") : "MMMM";
        case "day":
          return padded ? "DD" : "D";
        case "weekday":
          return "dddd";
        case "hour":
          return (hours12 ? "h" : "H").repeat(padded ? 2 : 1);
        case "minute":
          return "mm";
        case "second":
          return "ss";
        case "dayPeriod":
          return "A";
        default:
          return /[a-z]/i.test(value) ? `[${value}]` : value;
      }
    })
    .join("");
};

/**
 * The template of a token in a locale: its own `formats`, `en`'s, or `Intl`'s. A short form is its
 * long one with shorter names and numbers, the same as Day.js.
 */
const templateFor = (locale: yuga.Locale, token: string): string => {
  const { formats, name } = locale;
  const long = token.toUpperCase();

  return (
    formats?.[token] ??
    (token === long
      ? (formats?.[long] ??
        (name === "en" ? english[long]! : ((derived[name] ??= {})[long] ??= derive(name, long))))
      : templateFor(locale, long).replace(
          /(\[[^\]]+])|(MMMM|MM|DD|dddd)/g,
          (_, text?: string, short?: string) => text ?? short!.slice(1)
        ))
  );
};

const REGEX_TOKEN = /(\[[^\]]+])|(LTS?|l{1,4}|L{1,4})/g;

/**
 * Day.js's `localizedFormat`: the `LT`, `LTS`, `L`, `LL`, `LLL` and `LLLL` tokens, and their short
 * forms (`l`, `ll`, `lll`, `llll`), in formatting and parsing.
 *
 * - `en` has Day.js's templates, other locales' come from `Intl` (`dateStyle` and `timeStyle`), with
 *   4-digit years. A locale's `formats` win.
 * - Parsing expands the tokens in the format first, the same as Day.js's `customParseFormat`.
 *
 * ```ts
 * import { localizedFormat } from "yugajs/extension/localized-format";
 *
 * yuga.extend(localizedFormat);
 * yuga("2024-05-15T10:20").format("LLL"); // "May 15, 2024 10:20 AM"
 * ```
 */
export const localizedFormat = (): void => {
  ["LT", "LTS", "L", "LL", "LLL", "LLLL", "l", "ll", "lll", "llll"].forEach((token) =>
    yuga.$.formatToken(token, (instance, locale) => instance.format(templateFor(locale, token)))
  );

  // NOTE: Weekday names (`LLLL` has one) are read and ignored, the same as Day.js's `customParseFormat`
  // skips them. They go before `d`, the order of the keys is the order of the alternation.
  const map = <Record<string, string>>yuga.$.tokensMap;
  const rest = { ...map };

  Object.keys(map).forEach((key) => delete map[key]);
  Object.assign(map, { dddd: "(\\D+?)", ddd: "(\\D+?)", dd: "(\\D+?)" }, rest);

  const { parse } = yuga.$;

  yuga.$.parse = function (config, zone) {
    const { format, locale: preset } = config;

    if (typeof format === "string" && typeof config.parsable === "string") {
      const locale =
        yuga.locales[(preset && yuga.locale(preset, undefined, true)) || yuga.locale()] ?? yuga.en;

      config = {
        ...config,
        format: format.replace(REGEX_TOKEN, (token, text?: string) =>
          text ? token : templateFor(locale, token)
        ),
      };
    }

    return parse.call(this, config, zone);
  };
};

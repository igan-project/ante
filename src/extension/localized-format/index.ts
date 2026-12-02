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
 * A template out of the parts of `Intl`'s format, in the locale's order.
 *
 * NOTE: Years are 4 digits (`YYYY`) even where `dateStyle: "short"` has 2, the same as Day.js's
 * `L`. Text with letters is bracketed, so it isn't read as tokens.
 */
const derive = (name: string, token: string): string => {
  const [dateStyle, timeStyle] = styles[token]!;
  let parts: Intl.DateTimeFormatPart[];

  try {
    parts = new Intl.DateTimeFormat(name, { dateStyle, timeStyle }).formatToParts(sample);
  } catch {
    // NOTE: Names `Intl` rejects (a custom locale's "x_y") use `en`'s templates, the same as Day.js.
    return english[token]!;
  }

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
 * The templates of each locale, by token, with the `formats` they were read from.
 *
 * NOTE: `updateLocale` replaces `formats` (never mutates it), so a changed locale starts over.
 */
const resolved = new WeakMap<
  yuga.Locale,
  { formats: yuga.Locale["formats"]; templates: Formats; expanded: Formats }
>();

/**
 * The cached templates and expanded formats of a locale.
 */
const cacheOf = (locale: yuga.Locale) => {
  let cache = resolved.get(locale);

  if (!cache || cache.formats !== locale.formats) {
    resolved.set(locale, (cache = { formats: locale.formats, templates: {}, expanded: {} }));
  }

  return cache;
};

/**
 * The template of a token in a locale: its own `formats`, `en`'s, or `Intl`'s. A short form is its
 * long one with shorter names and numbers, the same as Day.js. Built once per locale and token.
 *
 * Used by `yugajs/extension/locale-data` (`longDateFormat`).
 */
export const templateFor = (locale: yuga.Locale, token: string): string => {
  const { templates } = cacheOf(locale);
  const cached = templates[token];

  if (cached) return cached;

  const { formats, name } = locale;
  const long = token.toUpperCase();
  const own = formats?.[token];

  if (own) return (templates[token] = own);
  if (token === long) {
    return (templates[token] =
      formats?.[long] ?? (name === "en" ? english[long]! : derive(name, long)));
  }

  return (templates[token] = templateFor(locale, long).replace(
    /(\[[^\]]+])|(MMMM|MM|DD|dddd)/g,
    (_, text?: string, short?: string) => text ?? short!.slice(1)
  ));
};

const REGEX_TOKEN = /(\[[^\]]+])|(LTS?|l{1,4}|L{1,4})/g;

/**
 * Day.js's `localizedFormat`: the `LT`, `LTS`, `L`, `LL`, `LLL` and `LLLL` tokens, and their short
 * forms (`l`, `ll`, `lll`, `llll`), in formatting and parsing.
 *
 * - `en` has Day.js's templates, other locales' come from `Intl` (`dateStyle` and `timeStyle`), with
 *   4-digit years. A locale's `formats` win.
 * - Parsing expands the tokens in the format first, the same as Day.js's `customParseFormat`. The
 *   weekday names of `LLLL` are checked by core's weekday tokens (unknown names are invalid).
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

  const { parse } = yuga.$;

  yuga.$.parse = function (config, zone) {
    const { format } = config;

    // NOTE: Most formats have no localized token, they skip the locale and the config copy.
    if (typeof format === "string" && /l/i.test(format) && typeof config.parsable === "string") {
      const { locale: preset } = config;
      // NOTE: The locale of a string parsable is the same as core's (`localeNameOf`).
      const locale =
        yuga.locales[(preset && yuga.locale(preset, undefined, true)) || yuga.locale()] ?? yuga.en;
      const formats = cacheOf(locale).expanded;
      const result = (formats[format] ??= format.replace(REGEX_TOKEN, (token, text?: string) =>
        text ? token : templateFor(locale, token)
      ));

      if (result !== format) config = { ...config, format: result };
    }

    return parse.call(this, config, zone);
  };
};

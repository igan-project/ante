import type { yuga } from "./index.js";
import {
  fieldsAt,
  fromWall,
  isYuga,
  shortUnit,
  mayBeUTC,
  isUndefined,
  offsetMinutes,
  shortUnits,
  timeClip,
  weekOfYear,
  zoneIdOf,
  type Wall,
  type Writable,
} from "./internal.js";
import { formatToken } from "./format.js";
import { current, en, locale, locales, type Formats } from "./locale.js";

/**
 * The time zone of new instances that don't set one, `undefined` is the system's.
 */
let defaultZone: string | undefined;

/**
 * Sets the time zone of new instances that don't set one (see `yuga.tz.setDefault`).
 */
export const setDefaultZone = (zone: string | undefined): void => {
  // NOTE: A zone is kept even when it is the system's, it stays put when `TZ` changes at runtime.
  defaultZone = isUndefined(zone) ? zone : zoneIdOf(zone);
};

/**
 * A compiled format: the regex that matches it, and the token of each capturing group.
 */
type Parser = [regex: RegExp, tokens: string[], strict: string];

/**
 * The tokens that are only parsed, `format` can't write them.
 */
const PARSE_ONLY = /^(?:S|SS|Y|X|x)$/;

/**
 * Compiled formats, the prototype is `null` so formats such as "constructor" are safe to use.
 *
 * NOTE: Formats are compiled once, changes to `tokensMap` and `parseTokens` don't apply to formats
 * already used.
 */
const parsers: Record<string, Parser> = Object.create(null);

/**
 * Compiles a format into the regex used to match it, text in brackets is literal (`"[at] HH:mm"`).
 *
 * NOTE: Text after the format is ignored, the same as Day.js and Moment.js (`"2024-05-15 extra"`).
 */
const compileFormat = (format: string, tokensMap: Record<string, string>): Parser => {
  const tokens: string[] = [];
  let strict = "";
  // NOTE: Each bracket, token or other character in turn, tokens come before single characters.
  // The extensions' tokens (see `parseTokens`) come first, they may share a prefix with core's.
  const source = format.replace(
    new RegExp(
      `\\[([^\\]]{0,256})]|${Object.keys({ ...utils.parseTokens, ...tokensMap }).join("|")}|[^]`,
      "g"
    ),
    (part, literal?: string) => {
      const pattern = isUndefined(literal)
        ? (tokensMap[part] ?? utils.parseTokens?.[part]?.[0])
        : undefined;

      // NOTE: The format for the strict check, the tokens `format` can't write are placeholders.
      strict += PARSE_ONLY.test(part) ? "[\0]" : part;

      if (isUndefined(pattern)) return (literal ?? part).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      tokens.push(part);

      return pattern;
    }
  );

  return [new RegExp(`^${source}`), tokens, strict];
};

/**
 * The lowercase names of each list of names, and of the first `length` letters of each, built once.
 */
const lowercased = new WeakMap<object, Record<number, string[]>>();

/**
 * The index of a lowercase name in a list of names (or in their first `length` letters),
 * case-insensitively. `-1` when unknown.
 */
const indexOfName = (lower: string, names: readonly string[] | undefined, length = 0): number => {
  if (!names) return -1;

  let cache = lowercased.get(names);

  if (!cache) lowercased.set(names, (cache = {}));

  return (cache[length] ??= names.map((value) =>
    value.slice(0, length || undefined).toLowerCase()
  )).indexOf(lower);
};

/**
 * A word in a parsed string (a month name), and words separated by spaces (a meridiem: `Intl`'s
 * aren't 2 Latin letters, "ДП", "午後", "a. m.", Hebrew's "יום א׳" weekdays).
 */
const word = "([^\\d\\s\\-_:/,()]+)";
const words = "([^\\d\\s\\-_:/,()]+(?:\\s[^\\d\\s\\-_:/,()]+)*)";

/**
 * The lowercase meridiems of each locale and whether they're after noon, built once per locale from
 * what `format` gives for every hour (`AM` / `PM` without a `meridiem`).
 */
const meridiems = new WeakMap<yuga.Locale, Map<string, boolean>>();

/**
 * Whether a meridiem is after noon in a locale, case-insensitively (Day.js's `customParseFormat`
 * matches the locale's `meridiem` too). `undefined` when it isn't one of the locale's.
 */
const isAfternoon = (input: string, localeData: yuga.Locale): boolean | undefined => {
  let periods = meridiems.get(localeData);

  if (!periods) {
    meridiems.set(localeData, (periods = new Map()));
    // NOTE: Some locales name more than two periods (Day.js's `ru` has times of day), the first
    // hour with a word decides it, so the hours go backwards.
    for (let hour = 24; hour--;) {
      periods.set(
        (localeData.meridiem?.(hour, 0, false) ?? (hour < 12 ? "am" : "pm")).toLowerCase(),
        hour > 11
      );
    }
  }

  return periods.get(input.toLowerCase());
};

/**
 * The index of a month name, case-insensitively, among the names of the token first and the other
 * names second (`MMM` also reads "May" and "September"), then the names used in a date (Russian's
 * "мая" next to "май", see `Formats`), the same as Day.js's `customParseFormat`. `-1` when
 * unknown.
 */
const monthIndexOf = (name: string, token: string, localeData: Formats) => {
  const { months, monthsShort } = localeData;
  const lower = name.toLowerCase();
  // NOTE: Locales without short names read the first 3 letters of the names, the same as `MMM`.
  const short = () =>
    monthsShort ? indexOfName(lower, monthsShort) : indexOfName(lower, months, 3);
  let index = token === "MMM" ? short() : indexOfName(lower, months);

  // NOTE: perf, the names in a date are only read (and built) for names that aren't standalone.
  if (index < 0) index = token === "MMM" ? indexOfName(lower, months) : short();
  if (index < 0) index = indexOfName(lower, localeData.$months);
  if (index < 0) index = indexOfName(lower, localeData.$monthsShort);

  return index;
};

/**
 * Whether a name is one of the locale's weekdays (long, short or minimal), case-insensitively.
 *
 * NOTE: Locales without short or minimal names read the first 3 (or 2) letters of the long names.
 */
const isWeekday = (name: string, { weekdays, weekdaysShort, weekdaysMin }: yuga.Locale) => {
  const lower = name.toLowerCase();

  return (
    indexOfName(lower, weekdays) > -1 ||
    (weekdaysShort ? indexOfName(lower, weekdaysShort) : indexOfName(lower, weekdays, 3)) > -1 ||
    (weekdaysMin ? indexOfName(lower, weekdaysMin) : indexOfName(lower, weekdays, 2)) > -1
  );
};

/**
 * Reads the epoch milliseconds out of a matched format, `NaN` when a value is invalid.
 *
 * Fields the format doesn't have default the same as Day.js's `customParseFormat` (and Moment.js):
 * without a year, the year (and without a month, the month and the date) is the current one,
 * otherwise the month and date are the first. The time defaults to midnight.
 */
const fromMatch = (
  [, tokens]: Parser,
  match: RegExpExecArray,
  timeZone: string | undefined,
  localeOf: () => yuga.Locale
): number => {
  const wall: (number | undefined)[] = [];
  let pm: boolean | undefined;
  let offset: number | undefined;

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    const raw = match[index + 1] ?? "";
    const value = parseInt(raw, 10);

    const at = tokenIndexes[token];

    if (!isUndefined(at)) {
      wall[at] = at === 1 ? value - 1 : value;
    } else if (token === "X" || token === "x") {
      return timeClip(+raw * (token === "X" ? 1e3 : 1));
    } else if (token === "A" || token === "a") {
      pm = isAfternoon(raw, localeOf());

      if (isUndefined(pm)) return NaN;
    } else if (token === "Z" || token === "ZZ") {
      offset = offsetMinutes(raw);
    } else if (token === "MMM" || token === "MMMM") {
      const month = monthIndexOf(raw, token, localeOf());

      if (month < 0) return NaN;
      wall[1] = month;
    } else if (token[0] === "d") {
      // NOTE: The weekday doesn't set the date, strict parsing checks it against the date.
      if (token[1] && !isWeekday(raw, localeOf())) return NaN;
    } else if (token === "S" || token === "SS") {
      // NOTE: "5" is 500ms and "05" is 50ms.
      wall[6] = value * (token === "S" ? 100 : 10);
    } else if (token === "YY") {
      wall[0] = utils.parseTwoDigitYear(raw);
    } else if (token === "Q") {
      wall[1] = (value - 1) * 3;
    }
  }

  const [year, month, date] = wall;
  // NOTE: Only read without a year, the rest default to the start of the year (or month).
  const now = isUndefined(year) ? fieldsAt(Date.now(), timeZone) : [];
  const values = <Wall>[
    year ?? now[0],
    month ?? now[1] ?? 0,
    date ?? (isUndefined(month) ? now[2] : 1) ?? 1,
    wall[3] ?? 0,
    wall[4] ?? 0,
    wall[5] ?? 0,
    wall[6] ?? 0,
  ];

  // NOTE: A weekday name alone doesn't say which date.
  if (tokens[0] && tokens.every((token) => token[0] === "d")) return NaN;
  // NOTE: The extensions' tokens, once the date is known (core's tokens skip them above).
  tokens.forEach((token, index) =>
    utils.parseTokens?.[token]?.[1](values, match[index + 1]!, localeOf())
  );
  // NOTE: 12 AM is midnight and 12 PM is noon, hours past 12 are already 24-hour (Day.js, Moment.js).
  if (!isUndefined(pm) && values[3] < 13) values[3] = (values[3] % 12) + (pm ? 12 : 0);

  return isUndefined(offset) ? fromWall(values, timeZone) : fromWall(values, "UTC") - offset * 6e4;
};

/**
 * The index each numeric token writes to in the wall-clock values (see `Wall`).
 */
const tokenIndexes: Record<string, number> = {
  YYYY: 0,
  Y: 0,
  MM: 1,
  M: 1,
  Do: 2,
  DD: 2,
  D: 2,
  HH: 3,
  H: 3,
  hh: 3,
  h: 3,
  mm: 4,
  m: 4,
  ss: 5,
  s: 5,
  SSS: 6,
};

/**
 * Day.js core's loose `YYYY-MM-DD HH:mm:ss.SSS` regex, separators are optional. It also reads ISO
 * 8601 expanded years (`-000001`, `+010000`) and their offset. Three digits after the year
 * (`2024-136`, `2024136T10:20`) are an ISO 8601 ordinal date, not a month and a date: it doesn't
 * match them (`yugajs/extension/iso` reads them).
 */
const REGEX_PARSE =
  /^([+-]\d{6}|\d{4})(?!-?\d{3}(?!\d))[-/]?(\d{1,2})?[-/]?(\d{0,2})[t\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?(Z|[+-]\d\d:?\d\d)?$/i;

/**
 * The format a strictly parsed string is compared with (Day.js's check, it must format back to
 * itself): the format of a parsed string, with the text the parse-only tokens (`S SS Y X x`)
 * matched as literals, `format` can't write them.
 */
export const strictFormat = (input: unknown, format: string): string => {
  const parser = parsers[format];
  const match = typeof input === "string" && parser?.[0].exec(input);

  if (!parser || !match) return format;

  const raws = parser[1].flatMap((token, index) =>
    PARSE_ONLY.test(token) ? match[index + 1]! : []
  );
  let at = 0;

  return parser[2].replace(/\0/g, () => raws[at++]!);
};

export const utils: yuga.Utils = {
  short: <yuga.Utils["short"]>(<unknown>shortUnits),
  unit: shortUnit,
  localeOf: (that) => locales[isYuga(that) ? that.$l : localeNameOf(that)] ?? en,
  wall: { y: 0, M: 1, D: 2, h: 3, m: 4, s: 5, ms: 6 } as const,
  weekOfYear,
  // NOTE: Longer tokens must come before shorter tokens that share their prefix (`YYYY` before `YY`),
  // the order of the keys is the order of the alternation in the tokens regex.
  tokensMap: {
    YYYY: "([+-]\\d{6}|\\d{4})",
    YY: "(\\d{2})",
    Y: "([+-]?\\d+)",
    MMMM: word,
    MMM: word,
    MM: "(\\d{2})",
    M: "(\\d{1,2})",
    Do: "(\\d{1,2})[^\\d\\s]*",
    DD: "(\\d{2})",
    D: "(\\d{1,2})",
    Q: "([1-4])",
    dddd: words,
    ddd: words,
    dd: words,
    d: "([0-6])",
    HH: "(\\d{2})",
    H: "(\\d{1,2})",
    hh: "(\\d{2})",
    h: "(\\d{1,2})",
    mm: "(\\d{2})",
    m: "(\\d{1,2})",
    ss: "(\\d{2})",
    s: "(\\d{1,2})",
    SSS: "(\\d{3})",
    SS: "(\\d{2})",
    S: "(\\d)",
    A: words,
    a: words,
    ZZ: "([+-]\\d\\d(?::?\\d\\d)?|Z)",
    Z: "([+-]\\d\\d(?::?\\d\\d)?|Z)",
    X: "(-?\\d+(?:\\.\\d+)?)",
    x: "(-?\\d+)",
  } as const,
  format: "YYYY-MM-DDTHH:mm:ssZ",
  formatToken,
  // NOTE: The same pivot as Day.js and Moment.js, "69" is 1969 and "68" is 2068.
  parseTwoDigitYear: (input) => +input + (+input > 68 ? 1900 : 2000),
  cascade(yugaClass) {
    (<Writable>yugaClass).$c = fieldsAt(yugaClass.$e, yugaClass.$z);

    return yugaClass;
  },
  zone(config) {
    const { parsable, utc, zone } = config;

    // NOTE: An empty time zone throws like any unknown one, only `undefined` is the system's.
    if (!isUndefined(zone)) return zoneIdOf(zone);
    // NOTE: Most parsables have no time zone of their own, skip the checks for them. Strings can
    // (`zoneOf`, an RFC 9557 annotation with `yugajs/extension/iso`).
    if (typeof parsable !== "object" || parsable === null || parsable instanceof Date) {
      return utc ? "UTC" : (this.zoneOf?.(config) ?? defaultZone);
    }
    if (isYuga(parsable)) return parsable.$z;
    if (parsable instanceof Temporal.ZonedDateTime) {
      const id = parsable.timeZoneId;

      // NOTE: perf, only ids that might be a name of UTC are looked up.
      return mayBeUTC.test(id) ? zoneIdOf(id) : id;
    }

    return utc ? "UTC" : defaultZone;
  },
  handlers: new Map(),
  parse(config, timeZone) {
    let { parsable, format } = config;

    if (parsable === null) return NaN; // NOTE: null is invalid.
    // NOTE: `Date.now` rather than `Temporal.Now` so fake timers apply.
    if (isUndefined(parsable)) return Date.now();
    if (typeof parsable === "number") return timeClip(parsable);
    if (typeof parsable === "string") {
      // NOTE: The config keeps the string as given, strict parsing compares it with the result.
      if (this.preparse) parsable = this.preparse(parsable, config);
      if (format) {
        if (this.parseFormat) format = this.parseFormat(format, config);

        const parser = (parsers[format] ??= compileFormat(format, this.tokensMap));
        const match = parser[0].exec(parsable);

        // NOTE: Strings that don't start with the format are invalid, the same as `customParseFormat`.
        return match
          ? fromMatch(parser, match, timeZone, () => locales[localeNameOf(config)] ?? en)
          : NaN;
      }
      // NOTE: Strings in UTC or with an offset skip the regex, it can't match a `+` or a `-` after
      // the time separator (and backtracks a lot to find out). The offset and the separator are
      // found apart, as one regex (`[t\s].*<offset>$`) is quadratic on long runs of whitespace.
      // NOTE: perf, a trailing "z" or "Z" (`| 32` lowercases it) is checked without a regex.
      const offset =
        (parsable.charCodeAt(parsable.length - 1) | 32) === 122
          ? undefined
          : /[+-]\d\d:?\d\d$/.exec(parsable);
      // NOTE: An offset has no separator in it, the separator is never after its start. Expanded years
      // (a sign first) are read here at their offset too, `Date` reads them in the system's time zone
      // and WebKit reads `-000001` as the year 1.
      const local =
        offset === null || (offset && parsable.search(/[t\s]/i) < 0) || parsable.charCodeAt(0) < 48;

      if (local) {
        const match = REGEX_PARSE.exec(parsable);

        // NOTE: Same as Day.js, local time, "00" is a valid (overflowing) date and only the first
        // 3 digits of the fraction are read as is ("5" is 5ms), with an offset as ISO 8601 (500ms).
        if (match && (!match[8] || parsable.charCodeAt(0) < 48)) {
          return (
            fromWall(
              [
                +match[1]!,
                +(match[2] ?? 1) - 1,
                +(match[3] || 1),
                ~~match[4]!,
                ~~match[5]!,
                // NOTE: A leap second (`:60`) is `:59`, the same as Temporal.
                ~~match[6]! - +(match[6] === "60"),
                ~~(<string>match[7]?.padEnd(match[8] ? 3 : 0, "0").slice(0, 3)),
              ],
              match[8] ? "UTC" : timeZone
            ) - (match[8] ? offsetMinutes(match[8]) * 6e4 : 0)
          );
        }
      }

      // NOTE: The same in every engine: Firefox's and WebKit's `Date` reject a lowercase `t` (after
      // the date) or `z`, WebKit's reads a leap second (`23:59:60Z`) as the next minute. perf,
      // checked at their place.
      let input = parsable;

      if (input.charCodeAt(10) === 116 || input.charCodeAt(input.length - 1) === 122) {
        input = input.toUpperCase();
      }
      if (input.charCodeAt(17) === 54) input = input.replace(":60", ":59");

      // NOTE: Strings the regex doesn't read go to `parseString` first (`Date` reads some ISO 8601
      // week and ordinal dates as years), strings in UTC or with an offset only when `Date` can't
      // read them (perf, they're the most common).
      const epoch = local ? NaN : Date.parse(input);

      return epoch === epoch
        ? epoch
        : (this.parseString?.(parsable, config, timeZone) ?? Date.parse(input));
    }
    if (parsable instanceof Date) return parsable.getTime();
    if (isYuga(parsable)) return parsable.$e;
    if (parsable instanceof Temporal.ZonedDateTime || parsable instanceof Temporal.Instant) {
      return parsable.epochMilliseconds;
    }
    if (parsable instanceof Temporal.PlainDate || parsable instanceof Temporal.PlainDateTime) {
      // NOTE: The fields of other calendars (Hebrew, …) aren't the ISO wall clock.
      const {
        year,
        month,
        day,
        hour = 0,
        minute = 0,
        second = 0,
        millisecond = 0,
      } = <Temporal.PlainDateTime>(
        (parsable.calendarId === "iso8601" ? parsable : parsable.withCalendar("iso8601"))
      );

      return fromWall([year, month - 1, day, hour, minute, second, millisecond], timeZone);
    }
    // NOTE: BigInt epoch milliseconds (Day.js's `bigIntSupport`), last so the other paths pay nothing.
    if (typeof parsable === "bigint") return timeClip(Number(parsable));

    // NOTE: The extensions' parsables (arrays, plain objects…) by constructor, so the order they're
    // installed in doesn't matter (the inputs above never get here, they pay nothing). Everything
    // else is read the same as the `Date` constructor would.
    return (
      this.handlers
        .get(Array.isArray(parsable) ? Array : (<object>(<unknown>parsable)).constructor)
        ?.parse?.(config, timeZone) ?? new Date(<string>parsable).getTime()
    );
  },
};

/**
 * The name of the locale of a config: its `locale` (resolved and registered), the locale of the
 * instance it parses, or the global one. Unknown locales are the global one, the same as Day.js.
 */
export const localeNameOf = ({ locale: preset, parsable }: yuga.Config): string =>
  (preset && locale(preset, undefined, true)) || (isYuga(parsable) ? parsable.$l : current);

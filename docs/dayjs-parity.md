# Day.js parity

How yugajs matches the API of `dayjs.min.js` (Day.js core, version 1.11.23, without plugins), and what it adds.

yugajs is built on the native [`Temporal`](https://tc39.es/proposal-temporal/) API: every instance is epoch milliseconds (`$e`, `NaN` when invalid) in a time zone (`$z`, `undefined` for the system's) with a locale (`$l`, the global locale when it was created), and `$T` is its `Temporal.ZonedDateTime` (`null` when invalid), built on first access. The system's time zone and UTC are read off `Date`, other time zones use cached offsets between transitions, so `Temporal` stays off the hot paths. **`Temporal` is a runtime requirement**, native in Node.js 26+ and current browsers, elsewhere from [`temporal-polyfill`](https://www.npmjs.com/package/temporal-polyfill); yugajs doesn't bundle one (see [Requirements](https://yuga.igan.dev/start/install/#requirements) in the docs).

Every row below is tested against Day.js (and Moment.js where Day.js core has no equivalent) in `tests/unit`.

Status of every Day.js core API in yugajs:

- ✅ Has it, with the same behavior
- ⚠️ Has it, but it behaves differently (see the notes, every difference is intentional)
- ❌ Missing

## Summary

| Area              | ✅  | ⚠️  | ❌  |
| ----------------- | --- | --- | --- |
| Factory & statics | 7   | 0   | 0   |
| Parsing           | 8   | 1   | 0   |
| Get & set         | 11  | 0   | 0   |
| Manipulate        | 0   | 4   | 0   |
| Display           | 9   | 3   | 0   |
| Query             | 4   | 0   | 0   |
| Locale            | 4   | 0   | 0   |
| Plugin internals  | 0   | 0   | 5   |

Every Day.js core API is implemented. The only gap left is running Day.js plugins unchanged: they reach into Day.js's internals (`$d`, `$utils`, `$set`…), which yugajs doesn't have (see Plugin internals). The ⚠️ rows differ only in edge cases where yugajs follows Moment.js or Temporal instead of a Day.js quirk.

## Factory & statics

| Day.js                                     | yugajs                                    | Status | Notes                                                                                                                                  |
| ------------------------------------------ | ----------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `dayjs(date?)`                             | `yuga(parsable?)`                         | ✅     |                                                                                                                                        |
| `dayjs.isDayjs(value)`                     | `yuga.isYuga(value)`                      | ✅     |                                                                                                                                        |
| `dayjs.unix(seconds)`                      | `yuga.unix(seconds)`                      | ✅     |                                                                                                                                        |
| `dayjs.extend(plugin, option?)`            | `yuga.extend(extension, config?)`         | ✅     | Installs each extension once, the same as Day.js.                                                                                      |
| `dayjs.locale(preset?, object?, isLocal?)` | `yuga.locale(preset?, object?, isLocal?)` | ✅     | Gets or sets the global locale, registers objects. Names are lowercased (`"en-GB"` is `"en-gb"`), unknown locales keep the global one. |
| `dayjs.Ls`                                 | `yuga.Ls` (alias of `yuga.locales`)       | ✅     | Registry of loaded locales, keyed by name. Any BCP 47 tag is built out of `Intl` on first use and registered.                          |
| `dayjs.en`                                 | `yuga.en`                                 | ✅     | The built-in English locale, the same names and ordinals as Day.js's (without the brackets around ordinals).                           |

yugajs also has:

- `yuga.plug(plugin, config?)`, which runs `plugin(config, yugajs)` (the factory rather than the class) and installs each plugin once, the same as `extend`.
- `yuga.tz(parsable, zone)` / `yuga.tz(parsable, format, zone)`, Day.js's `timezone` plugin: wall clocks are read in the time zone, moments keep their moment. A format needs `custom-parse-format`.

## Parsing

| Day.js                                          | yugajs                         | Status | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------- | ------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dayjs()` (now)                                 | `yuga()`                       | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `dayjs(Date)` / `dayjs(timestamp)`              | `yuga(Date)` / `yuga(number)`  | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `dayjs(dayjsObject)`                            | `yuga(yugaObject)`             | ✅     | Keeps the time zone and the locale.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `dayjs(null)` (invalid)                         | `yuga(null)`                   | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `dayjs("2024-05-15")`                           | `yuga("2024-05-15")`           | ✅     | Date-only strings are **local** midnight, the same as Day.js.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `dayjs("20240515")`, `dayjs("2024-5-15 10:20")` | same                           | ✅     | Day.js core's loose `YYYY-MM-DD HH:mm:ss.SSS` regex (separators optional, local time, not for strings ending in `Z` or an offset). Other strings fall back to `new Date(string)`, the same as Day.js.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `dayjs("-002024-05-15T10:20")`                  | same                           | ⚠️     | **Intentional:** ISO 8601 expanded years (a sign and 6 digits, `-000001`, `+010000`) are read by the same regex. Without an offset they are the wall clock in the instance's time zone (local, `yuga.utc` or `yuga.tz`), and a date alone is midnight there, like `"2024-05-15"`. With `Z` or an offset they are at that offset, and the fraction is ISO 8601's (`.5` is 500 ms, truncated to milliseconds), the same as 4-digit strings with an offset; local strings keep Day.js's rule (`.5` is 5 ms). Day.js reads them with `Date`: a date alone in UTC, a time in the system's time zone even for `dayjs.utc` (off by the local mean time), and WebKit reads `-000001` as the year 1. A 4-digit string with an offset and no time separator (`"2024-05-15-02:00"`) stays invalid, like Day.js. |
| `dayjs(date, { utc: true })`                    | `yuga(date, { utc: true })`    | ✅     | The `"UTC"` time zone. Parsables with a time zone of their own (instances, `Temporal.ZonedDateTime`) keep it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `dayjs(date, { locale: "es" })`                 | `yuga(date, { locale: "es" })` | ✅     | Day.js core ignores a string as the second argument (`dayjs(date, "es")` stays `en`); yugajs reads a string as a format, and `yuga(date, format, "es")` sets both (the `customParseFormat` signature).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

The second argument is a format or an options object (`{ format, utc, zone, locale }`):

```ts
yuga(parsable?);
yuga(parsable, format | formats, locale?, strict?);
yuga(parsable, format | formats, strict);
yuga(parsable, { format?, utc?, zone?, locale? });
```

Formats need `yugajs/extension/custom-parse-format` (see [Custom parse format](#custom-parse-format)), the same as Day.js's `customParseFormat` plugin. Without it a string with a format (or a list of formats, strict or not, in `yuga`, `yuga.utc` and `yuga.tz`) is invalid, never a throw: Day.js core ignores the format and parses the string as if it had none. Values that aren't strings ignore the format, strict or not. Core also parses `Temporal.ZonedDateTime` (keeping its time zone), `Temporal.Instant`, `Temporal.PlainDateTime` and `Temporal.PlainDate` (in the instance's time zone).

Differences in edge cases:

- ⚠️ **Intentional:** years `0000`–`0099` in parsed strings stay as written (`yuga("0050-01-01").year()` is `50`). Day.js, through `new Date(y, …)`, reads `"0050"` as 1950.
- Numbers outside of `Date`'s range (±8.64e15 ms) are invalid, the same as Day.js.

## Custom parse format

`yuga.extend(customParseFormat)` from `yugajs/extension/custom-parse-format` is Day.js's `customParseFormat` plugin: `yuga(string, format, locale?, strict?)`, `yuga(string, [formats])`, `yuga(string, { format })`, `yuga.utc(string, format, locale?, strict?)` and `yuga.tz(string, format, zone)`. It has the same defaults: tokens `Y YYYY YY M MM MMM MMMM D DD Do d dd ddd dddd H HH h hh m mm s ss S SS SSS A a Q Z ZZ X x` and `[literal text]` (`w ww` with `yugajs/extension/weeks`); `YYYY` also reads ISO 8601 expanded years (`-000001`, `+010000`); a format without a year uses the current year (and without a month, the current month and date), otherwise the 1st of the month; the time defaults to midnight; an offset (`Z`) makes the string a moment; strings that don't match are invalid, and text after the format is ignored.

```ts
import { yuga } from "yugajs";
import { customParseFormat } from "yugajs/extension/custom-parse-format";

yuga.extend(customParseFormat);
yuga("15/05/2024", "DD/MM/YYYY");
```

Differences in edge cases:

- ⚠️ **Intentional:** the literal text of a format must match (`yuga("2024/05/15", "YYYY-MM-DD")` is invalid); `customParseFormat` and Moment.js skip separators. Month names (`MMM`, `MMMM`) match case-insensitively, short or long, the same as Moment.js (Day.js needs the exact case).
- ⚠️ **Intentional:** weekday names (`dd`, `ddd`, `dddd`) are read against the locale's names, case-insensitively, and an unknown one is invalid (Moment.js). Day.js has no weekday tokens and accepts any word. A name that doesn't match the date is valid unless parsing is strict (Day.js's leniency, Moment.js is invalid). A format with only weekdays is invalid.
- Strict parsing (`yuga(value, format, strict)` or `yuga(value, format, locale, strict)`) is Day.js's check: the input must format back to itself (the text of the parse-only tokens `S SS Y X x` is kept as is, `format` can't write them, Day.js is always invalid with them), so overflowing values (`"2024-02-30"`) and mismatched weekdays are invalid. An array of formats tries each in order and keeps the first valid result.
- `yuga.$.parseTwoDigitYear(input)` (default: `"69"` is 1969, `"68"` is 2068) is Day.js's `parseTwoDigitYear` option, set it on `yuga.$` rather than as a plugin option.
- `w` and `ww` need `yugajs/extension/weeks` (see [Weeks extension](#weeks-extension)), the same as Day.js's `weekOfYear` plugin. Without it they are literal text.
- Numbers outside of `Date`'s range (±8.64e15 ms) are invalid, the same as Day.js. A wall clock in a time zone is valid when its instant is in the range, even past the last UTC day east of UTC (`+275760-09-13T09:00` in Tokyo) or before the first one west of UTC, the same as Temporal.
- Extensions add parsing tokens with `yuga.$.parseTokens` and rewrite formats with `yuga.$.parseFormat` (see the hooks in [Plugin internals](#plugin-internals)), in either install order. `yuga.$.tokensMap` has the regex of each built-in token.

ISO 8601 strings in core, beyond Day.js (see the intentional differences 28 to 32, `tests/unit/iso.test.ts`):

- Leap seconds: `:60` is `:59`, the same as `Temporal.PlainTime.from` (Day.js: the next minute, or WebKit's `Date` decides).
- Lowercase `t` (after the date) and `z` are read the same in every engine (Firefox's and WebKit's `Date`, so Day.js there, reject them).
- Ordinal dates (`2024-136`) are invalid; Day.js reads them as month 13, day 6 (`2025-01-06`).

### `yugajs/extension/iso`

`yuga.extend(iso)` reads the ISO 8601 and RFC 9557 strings core doesn't, the same as Temporal (tested against it in `tests/unit/iso-extension.test.ts`). Day.js reads none of them.

| Input                                                                       | Result                                                                                                                                                                                                           |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2024-05-15T10:20:30+02:00[Europe/Paris]` (RFC 9557, Temporal's `toString`) | That moment, and the instance is in Europe/Paris (the same as `yuga(zonedDateTime)`). An offset the time zone doesn't have at that wall clock is invalid (Temporal's `"reject"`).                                |
| `2024-05-15T10:20:30[Europe/Paris]`, `2024-05-15[Europe/Paris]`             | The wall clock in that time zone.                                                                                                                                                                                |
| `…Z[u-ca=iso8601]`, `[!Europe/Paris]`                                       | Other annotations and `!` flags are ignored. Calendars other than ISO's (`[u-ca=hebrew]`) are invalid.                                                                                                           |
| `20240515T102030+0200`, `+02`, `+05:30:15`, `10:20:30,5`                    | The basic format, hour-only offsets, offsets with seconds and comma fractions, read exactly.                                                                                                                     |
| `2024-W20-3`, `2024W203`, `2024-W20` (the Monday), `2024-136`, `2024136`    | Week and ordinal dates in the instance's time zone, like `2024-05-15`, with any time, offset or annotation after them. Dates that don't exist (week 53 of a year with 52, day 366 of a common year) are invalid. |

`yuga.utc(string)`, `yuga.tz(string, zone)` and the `zone` option keep the moment and set their own time zone. With it, `yuga(instance.toTemporal().toString())` is the same instance, in the same time zone. Core reads every string first and hands it the ones it can't (`yuga.$.parseString`, `yuga.$.zoneOf`), so strings core reads cost nothing more; Temporal reads only those `ISO` matches.

## Get & set

| Day.js                                   | yugajs              | Status | Notes                                                                                                                                                                                          |
| ---------------------------------------- | ------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.millisecond()` / `.millisecond(value)` | same                | ✅     |                                                                                                                                                                                                |
| `.second()` / `.second(value)`           | same                | ✅     |                                                                                                                                                                                                |
| `.minute()` / `.minute(value)`           | same                | ✅     |                                                                                                                                                                                                |
| `.hour()` / `.hour(value)`               | same                | ✅     |                                                                                                                                                                                                |
| `.date()` / `.date(value)`               | same                | ✅     |                                                                                                                                                                                                |
| `.day()` / `.day(value)`                 | same                | ✅     | Both keep Sunday as `0` and move within the current Sunday-to-Saturday week.                                                                                                                   |
| `.month()` / `.month(value)`             | same                | ✅     |                                                                                                                                                                                                |
| `.year()` / `.year(value)`               | same                | ✅     |                                                                                                                                                                                                |
| `.clone()`                               | same                | ✅     |                                                                                                                                                                                                |
| `.get(unit)`                             | `.get(unit)`        | ✅     | Units are case-insensitive (`get("Year")`, `get("MONTHS")`), except the short `D` and `M`, the same as Day.js.                                                                                 |
| `.set(unit, value)`                      | `.set(unit, value)` | ⚠️     | Same overflow (`date(32)`, `hour(25)`) and month / year clamping (Jan 31 `month(1)` is Feb 29 in 2024) as Day.js. **Intentional:** a repeated DST time keeps the instance's offset, see below. |

Setting a time that a DST transition skips moves forward, the same as `Date` and Day.js. ⚠️ **Intentional:** a repeated time keeps the instance's offset when it is still valid, like Temporal's `with` (`offset: "prefer"`) and Luxon: `minute(0)` of the second 01:30 of a DST fall back is the second 01:00 (Day.js and Moment.js give the first one, through `Date`). Otherwise it is the earlier offset. `add` resolves repeated times the same as Temporal's `add` (the earlier offset), and adding no days or months is the same instant.

yugajs also has `.week()` (the ISO week) and `.quarter()`, which Day.js only offers through the `isoWeek` and `quarterOfYear` plugins. Day.js's `weekOfYear` plugin's `week()` is the locale week; in yugajs that is the `w` format token of `yugajs/extension/weeks`. `quarter(n)` keeps the month within the quarter and clamps the date like `month(n)` (May 31 `quarter(1)` is Feb 29 in 2024), and a fractional `week(n)` rounds its days the same as `isoWeek(n)` (`week(1.5)` is 3.5 days, rounded to 4; Moment.js rounds negative halves away from zero).

### Weeks extension

`yuga.extend(weeks)` from `yugajs/extension/weeks` adds Day.js's `weekday`, `isoWeek` and `isoWeekYear`, `weekYear` and `isoWeeksInYear` plugins' methods, compared against Day.js for every day around New Year over 12 years in `en`, `en-gb`, `de`, `fr`, `ar` and `he` (`tests/unit/weeks.test.ts`).

| Day.js                             | yugajs | Status | Notes                                                                                                                                             |
| ---------------------------------- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.weekday()` / `.weekday(n)`       | same   | ✅     | 0 is the first day of the locale's `weekStart`.                                                                                                   |
| `.isoWeekday()` / `.isoWeekday(n)` | same   | ⚠️     | Monday is 1 and Sunday 7. An invalid instance is `NaN` (Day.js reads it as 7).                                                                    |
| `.isoWeek()` / `.isoWeek(n)`       | same   | ✅     | An alias of `week()`.                                                                                                                             |
| `.isoWeekYear()`                   | same   | ✅     |                                                                                                                                                   |
| `.weekYear()`                      | same   | ⚠️     | The week year of the locale's `weekStart` and `yearStart`. Day.js's `week()` is 0 in the last millisecond before the first week, yugajs is exact. |
| `.isoWeeksInYear()`                | same   | ✅     | 52 or 53, without Day.js's `isLeapYear` plugin.                                                                                                   |

It also adds the week format tokens of Day.js's `weekOfYear` and `isoWeek` plugins (with `advancedFormat`), compared against Moment.js every day around New Year from 2015 to 2030 in `en`, `en-gb`, `fr`, `de`, `ar`, `he` and `ja`, and in the years 0-99:

| Token    | Formats                                                                                       | Parses                                                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `w` `ww` | The week of the year in the locale's weeks (its `weekStart` and `yearStart`, Moment.js's `w`) | Moves the date to that week of the year, within the year of the date, in the locale's weeks, with `custom-parse-format` (Day.js's `customParseFormat` with `weekOfYear`) |
| `W` `WW` | The ISO week, `week()`                                                                        | Not parsed, it is literal text in formats                                                                                                                                |

Without the extension they are literal text (`format("w")` is `"w"`), the same as Day.js without the plugins. Format parsing reads them through `yuga.$.parseTokens`, the hook for extensions' parsing tokens.

### Helper extensions

Five small extensions, one each so apps load only what they use, compared against Day.js's plugins over leap and common years (centuries included), the year ends, DST days and five time zones (`tests/unit/helpers-extensions.test.ts`). They read the instance's cached fields in its time zone.

| Day.js                           | yugajs                                  | Status | Notes                                                                                                                                                                                                                |
| -------------------------------- | --------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.dayOfYear()` / `.dayOfYear(n)` | same, `yugajs/extension/day-of-year`    | ✅     | 1 to 366, the setter adds the difference in days. `NaN` when invalid.                                                                                                                                                |
| `.isLeapYear()`                  | same, `yugajs/extension/is-leap-year`   | ✅     | `false` when invalid.                                                                                                                                                                                                |
| `.toArray()`                     | same, `yugajs/extension/to-array`       | ✅     | `[year, month, date, hour, minute, second, millisecond]`, month 0-based.                                                                                                                                             |
| `.toObject()`                    | same, `yugajs/extension/to-object`      | ✅     | `{ years, months, date, hours, minutes, seconds, milliseconds }`.                                                                                                                                                    |
| `.milliseconds()` … `.dates()`   | same, `yugajs/extension/plural-get-set` | ⚠️     | Aliases of the singular getters and setters. **Intentional:** `weeks()` and `isoWeeks()` are the ISO week (core's `week()`, no weeks extension needed); Day.js's `weeks()` is its `weekOfYear` plugin's locale week. |

## Manipulate

| Day.js                    | yugajs           | Status | Notes                                                                                                                                                                                                                   |
| ------------------------- | ---------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.add(value, unit?)`      | same             | ⚠️     | Same units and results (months clamp, days keep the wall clock across DST, hours are absolute), except lowercase `q` and the Day.js DST bug below.                                                                      |
| `.subtract(value, unit?)` | same             | ⚠️     | `add` with a negated value.                                                                                                                                                                                             |
| `.startOf(unit)`          | `.startOf(unit)` | ⚠️     | Same for every unit, weeks start on the locale's `weekStart` (Sunday for `en`). In the repeated hour of a DST fall back, `h`, `m` and `s` keep the instance's offset (Moment.js); Day.js moves to the first occurrence. |
| `.endOf(unit)`            | `.endOf(unit)`   | ⚠️     | The start of the next unit minus 1 ms, see `startOf`.                                                                                                                                                                   |

The differences:

- ⚠️ **Intentional:** lowercase `q` is a quarter for `add`, `startOf`, `diff` and comparisons. Day.js core reads it as an unknown unit (milliseconds), and has no `Q` either (`quarterOfYear` plugin); Moment.js has `Q` only. Fractional quarters are truncated like months (Moment.js rounds them).
- ⚠️ **Day.js bug:** `dayjs("1990-03-30 02:30").add(1, "M")` (New York) is `1990-04-30 03:30`. Day.js's month setter passes through the 1st of the target month, a DST gap on 1990-04-01, and keeps the moved hour. yugajs gives `02:30`, the same as Moment.js.
- yugajs also has `"isoWeek"` for `startOf` / `endOf` (Monday weeks, the `isoWeek` plugin).
- At the ends of the range (±8.64e15 ms), a result past it is invalid, the same as Day.js: `add`, `set`, and a `startOf` / `endOf` of any unit (`yuga(8.64e15).endOf("s")`, so `isSame(…, "s")` is `false` there too). A wall clock in a time zone keeps its instant while that is in the range (`yuga(8.64e15, { zone: "Asia/Tokyo" }).tz("Pacific/Chatham", true)`, the same as Temporal).

## Display

| Day.js                        | yugajs                          | Status | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | ------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.valueOf()`                  | same                            | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `.toDate()`                   | same                            | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `.toISOString()`              | same                            | ✅     | Throws a `RangeError` for invalid instances, the same as Day.js. Years outside 0-9999 are ISO 8601 expanded years (`-000001-01-01T00:00:00.000Z`, `+010000-…`), the same as `Date#toISOString` (Day.js), built without `Date`. `toISOString(true)` keeps the instance's offset (`"2024-05-15T10:20:30.000+02:00"`), Moment.js's `toISOString(true)`; for RFC 9557 (`"…+02:00[Europe/Paris]"`) use `toTemporal().toString()`, which `yuga()` reads back to the same instance with `yugajs/extension/iso`. |
| `.toString()`                 | `.toUTCString()`                | ✅     | Day.js's `toString()` returns the UTC string (`"Wed, 15 May 2024 10:00:00 GMT"`), yugajs's `toUTCString()` returns the same.                                                                                                                                                                                                                                                                                                                                                                             |
| `.toString()`                 | `.toString()`                   | ⚠️     | **Intentional.** yugajs returns the local string in the instance's time zone, like `Date#toString()` (`"Wed May 15 2024 06:00:00 GMT-0400 (Eastern Daylight Time)"`). Use `toUTCString()` for Day.js's output.                                                                                                                                                                                                                                                                                           |
| `.unix()`                     | same                            | ✅     | Seconds since the epoch, floored.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `.daysInMonth()`              | same                            | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `.toJSON()`                   | same                            | ✅     | `toISOString()` (expanded years outside 0-9999), or `null` when invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `.utcOffset()`                | same                            | ⚠️     | Minutes from UTC, rounded to 15 (`-240` for New York in summer), from the instance's time zone. **Intentional:** `NaN` when invalid in every time zone, UTC included (Day.js's `utc` plugin gives `0` for an invalid UTC instance).                                                                                                                                                                                                                                                                      |
| `.format(template?)`          | same                            | ⚠️     | Every core token, `[escaped text]`, and the default ISO 8601 template (`"…Z"` in UTC, the same as the `utc` plugin). Names come from the instance's locale. **Intentional:** `YYYY` and `YY` of years outside 0-9999 and below 10, see below.                                                                                                                                                                                                                                                            |
| `.diff(date?, unit?, float?)` | `.diff(date?, unit?, options?)` | ⚠️     | The same results for every unit (Moment.js's month difference for `M`, `Q`, `y`; offset changes discounted for `d` and `w`; truncated unless `float`). **Intentional:** invalid dates are `NaN` for every unit, Day.js gives `0` for months, quarters and years.                                                                                                                                                                                                                                         |

`format` also has the `advancedFormat` tokens `Do` and `Q`, compared against Moment.js. The week tokens `w`, `ww`, `W` and `WW` are in `yugajs/extension/weeks` (see [Weeks extension](#weeks-extension)); without it they are literal text, the same as Day.js without its `weekOfYear` and `isoWeek` plugins. `diff`'s third argument can be `{ float, exact }`: `exact` uses Temporal's calendar arithmetic (`ZonedDateTime#until`), where Jan 31 to Feb 29 is exactly 1 month. It never throws. **Limitation:** at the very ends of the range (±8.64e15 ms), where the unit after the whole ones ends past it and Temporal can't total the difference in days or longer, it is `NaN` (`yuga(8.64e15).diff(0, "d", { exact: true })`). Time units always have a number. The default mode's months, quarters and years are `NaN` there too when an anchor (the date plus whole months) is past the range (`yuga(8.64e15).diff(0, "M")`), Day.js and Moment.js give `0`.

Year tokens of years outside 0-9999 are ISO 8601 expanded years, the same as `toISOString()` and Temporal's `toString()`:

| Year  | `YYYY` (yugajs) | `YYYY` (Day.js) | `YY` (yugajs) | `YY` (Day.js) | `YY` (Moment.js) |
| ----- | --------------- | --------------- | ------------- | ------------- | ---------------- |
| -1    | `-000001`       | `00-1`          | `01`          | `-1`          | `-01`            |
| -100  | `-000100`       | `-100`          | `00`          | `00`          | `00`             |
| 5     | `0005`          | `0005`          | `05`          | `5`           | `05`             |
| 2024  | `2024`          | `2024`          | `24`          | `24`          | `24`             |
| 10000 | `+010000`       | `10000`         | `00`          | `00`          | `00`             |

`YY` is the last 2 digits of the `YYYY` year. The `YYYY` parse token reads expanded years too, so formatted dates parse back.

## Localized formats

`yugajs/extension/localized-format` is Day.js's `localizedFormat`: the `LT`, `LTS`, `L`, `LL`, `LLL` and `LLLL` tokens and their short forms `l`, `ll`, `lll`, `llll`, in formatting and, with `custom-parse-format`, parsing (its `yuga.$.parseFormat` hook expands them first, the same as Day.js's `customParseFormat`; the two install in either order).

- `en` has Day.js's templates exactly, compared against Day.js for every token.
- Other locales' templates come from `Intl.DateTimeFormat` (`dateStyle` and `timeStyle`: `short` for `L` and `LT`, `medium` for `LTS`, `long` for `LL`, `long` and `short` for `LLL`, `full` and `short` for `LLLL`), in the locale's order. Years are always 4 digits (`dateStyle: "short"` has 2 in many locales, `de` is `15.05.24`), the same as Day.js's `L`. Templates are built once per locale.
- A locale object's `formats` (`{ LT, LTS, L, LL, LLL, LLLL }`) win over `Intl`. A short form is its long one with `MMM`, `ddd`, `M` and `D`, unless it has its own template.
- Parsing `LLLL` and `llll` reads the weekday name with `custom-parse-format`'s weekday tokens: it is checked against the locale's names (an unknown one is invalid, like Moment.js), where Day.js's `customParseFormat` can't parse it (the date is invalid).
- A custom locale whose name `Intl` rejects (`"x_y"`) and has no `formats` uses `en`'s templates, the same as Day.js.

## UTC & time zones

Day.js's `utc` and `timezone` plugins are in core, an instance's time zone is an IANA id or a fixed offset (`"-04:00"`).

| Day.js                                                       | yugajs                                       | Status | Notes                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------ | -------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dayjs.utc(date?, format?, locale?, strict?)`                | `yuga.utc(date?, format?, locale?, strict?)` | ✅     | `yuga(…, { utc: true })`, formats and `strict` need `custom-parse-format` (Day.js's `customParseFormat`).                                                                                                                                                                                                                                                                                            |
| `.utc(keepLocalTime?)`                                       | same                                         | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                      |
| `.local()`                                                   | `.local(keepLocalTime?)`                     | ✅     | `keepLocalTime` is a yugajs addition, mirroring `utc(true)` and `tz(zone, true)`.                                                                                                                                                                                                                                                                                                                    |
| `.isUTC()`                                                   | same                                         | ✅     | True for `"UTC"`, and `"Etc/UTC"`, `"Etc/GMT"`, `"+00:00"` and the other names of UTC, which are canonicalized to `"UTC"` when an instance is created (so they get the `…Z` default format too).                                                                                                                                                                                                     |
| `.utcOffset(offset, keepLocalTime?)`                         | same                                         | ⚠️     | Minutes, hours when 16 or less in absolute value, or a string (`"-04:00"`, `"+0530"`, an unparsable one returns the same instance). `0` is `utc()`, other offsets are fixed-offset time zones. **Intentional:** `"+05"` is `+05:00` (Day.js gives an invalid date), and across a DST change of the system's time zone it is exact (Day.js is an hour off).                                           |
| `dayjs.tz(date, format?, zone)`, `.tz(zone, keepLocalTime?)` | same                                         | ✅     |                                                                                                                                                                                                                                                                                                                                                                                                      |
| `dayjs.tz.guess()`                                           | `yuga.tz.guess()`                            | ✅     | `Temporal.Now.timeZoneId()`.                                                                                                                                                                                                                                                                                                                                                                         |
| `dayjs.tz.setDefault(zone?)`                                 | `yuga.tz.setDefault(zone?)`                  | ⚠️     | **Intentional:** the time zone of every new instance that doesn't set one (`yuga("…")`, `yuga.tz("…")`), not only of `dayjs.tz`. `undefined` resets to the system's. A zone stays that zone even when it is the system's (it doesn't follow runtime `TZ` changes), its instances read their fields through the offset cache instead of `Date`: the first getter takes about 140 ns instead of 60 ns. |
| `.offsetName(type?)`                                         | same                                         | ⚠️     | `"short"` (`"EDT"`, the default) or `"long"` (`"Eastern Daylight Time"`), always in `en-US`. **Intentional:** the instance's time zone (Day.js gives the system's for `utc()` instances), `"UTC"` for UTC.                                                                                                                                                                                           |

## Query

| Day.js                    | yugajs | Status | Notes                                                                                                                                        |
| ------------------------- | ------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `.isBefore(date?, unit?)` | same   | ✅     | The end of the instance's unit is before the date.                                                                                           |
| `.isSame(date?, unit?)`   | same   | ✅     | The date is within the instance's unit, in the instance's time zone and locale (`"week"` is Sunday to Saturday in `en`, the same as Day.js). |
| `.isAfter(date?, unit?)`  | same   | ✅     | The date is before the start of the instance's unit.                                                                                         |
| `.isValid()`              | same   | ✅     |                                                                                                                                              |

yugajs also has `isSameOrBefore` and `isSameOrAfter` (plugins in Day.js), and accepts `quarter` and `isoWeek` as comparison units (compared against Moment.js).

### `yugajs/extension/is-between`

| Day.js (`isBetween` plugin)             | yugajs | Status | Notes                                                                                                                                                  |
| --------------------------------------- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.isBetween(a, b, unit?, inclusivity?)` | same   | ✅     | Bounds in either order, any parsable; `"()"` by default, `"[]"`, `"[)"` and `"(]"`; compared by unit when given (so `quarter` and `isoWeek` work too). |

An invalid instance is only between `"[]"` bounds, the same as Day.js (`!isBefore` is `true` for `NaN`).

## Locale

| Day.js                         | yugajs    | Status | Notes                                                                                        |
| ------------------------------ | --------- | ------ | -------------------------------------------------------------------------------------------- |
| `.locale()`                    | same      | ✅     | The instance's locale name (`"en"`).                                                         |
| `.locale(preset, object?)`     | same      | ✅     | A clone in another locale, the global locale stays. An unknown locale keeps the current one. |
| Built-in `en` locale           | `yuga.en` | ✅     | `name`, `weekdays`, `months` and `ordinal`, the same as Day.js's.                            |
| Locale-aware `startOf("week")` | same      | ✅     | Uses the locale's `weekStart`, also for `endOf`, `isSame`, `isBefore` and `isAfter`.         |

Day.js ships a file per locale; yugajs builds any BCP 47 tag out of `Intl` on first use (`yuga().locale("fr")`), with no locale files: month and weekday names (long, short, minimal), the meridiem, `weekStart` (`Intl.Locale#getWeekInfo`) and `yearStart` (CLDR's territories whose first week needs 4 days, since Node.js 26's `getWeekInfo` has no `minimalDays`). Each list of names (and the meridiem) is built on its first use, so registering a locale is cheap.

Like Day.js's `ru`, `uk` and `pl` files (`months.f` and `months.s`), `Intl` locales also have the month names used in a date where they differ (Russian's genitive `15 мая` next to `май`, read off `Intl` formatting a day with its month). `MMMM` and `MMM` use them when the template has a day before the month, with Day.js's rule extended with an optional `.` or `,` before the space after the day (`/D[oD]?(\[[^[\]]*\]|[.,]?\s)+MMMM?/`, tested against the whole template; Czech's `15. května` where Day.js has `15. květen`), and parsing reads both forms (Day.js's `customParseFormat` reads December in a date as month 24, December of the next year; yugajs reads it as December, the same as Moment.js). Custom locale objects only have the standalone names. `Intl` has no ordinal suffixes, so only English has them. A locale object (`yuga.locale({ name, months, … })`) overrides `Intl`.

### Intl versus Day.js's locale files

Tested over every month, the first week of each month, and 3 times of day (`tests/unit/locale.test.ts`), with templates that put a day before the month (`D MMMM`, `Do MMMM`) and after it (`MMMM D`). `weekStart` matches for every locale tested. Templates not listed are identical.

<!-- cspell:disable -- Month and weekday names in other languages. -->

| Locale  | Templates that differ                              | Why                                                                                                                                                                                                                                                                                                                                                             |
| ------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `en`    | none                                               | `yuga.en` is Day.js's `en`.                                                                                                                                                                                                                                                                                                                                     |
| `en-gb` | `MMM`, `D MMM`                                     | Intl abbreviates September as "Sept".                                                                                                                                                                                                                                                                                                                           |
| `fr`    | `Do`, `Do MMMM`                                    | Day.js's ordinal is "1er", Intl has no ordinals.                                                                                                                                                                                                                                                                                                                |
| `de`    | `MMM`, `ddd`, `Do`, `Do MMMM`                      | Day.js's short names end with a period (`Jan.`, `So.`), its ordinal is "1.". In a date Intl's short months have the period too (`15. Jan.`, the same as Day.js).                                                                                                                                                                                                |
| `he`    | `MMM`, `D MMM`, `dddd`, `ddd`, `dd`                | Intl's short months have a geresh (`ינו׳`), its weekdays are prefixed with "day" (`יום ראשון`), and Day.js's `weekdaysMin` has a typo (`ו` rather than `ו׳`).                                                                                                                                                                                                   |
| `ar`    | `dddd`, `ddd`, `A`, `a`                            | Intl's Monday is `الاثنين` (Day.js `الإثنين`), its short weekdays are the long ones, and Day.js's meridiem reads 12:00 as `ص` (AM).                                                                                                                                                                                                                               |
| `ru`    | `Do MMMM`, `D MMM`, `ddd`, `A`, `a`                | Both use the genitive after a day (`15 мая`, `D MMMM` matches). Day.js's `advancedFormat` replaces `Do` before the locale reads the template, so its `Do MMMM` is nominative (`1 январь`). Intl abbreviates June and July in a date (`1 июн.`, Day.js `1 июня`), its short weekdays are 2 letters (`вс`, Day.js `вск`), and Day.js's meridiem is a time of day. |
| `uk`    | `Do MMMM`, `MMM`, `D MMM`, `dddd`, `ddd`, `A`, `a` | Both use the genitive after a day (`1 січня`), `Do MMMM` as in `ru`. Intl's short months end with a period (`січ.`), its apostrophe is `ʼ` (`пʼятниця`, Day.js `п’ятниця`), its short weekdays are 2 letters (`пн`, Day.js `пнд`) and its meridiem is `ДП` (Day.js `AM`).                                                                                       |
| `pl`    | `Do MMMM`, `ddd`, `dd`, `Do`                       | Both use the genitive after a day (`1 stycznia`), Day.js only after `D` and a space (its `Do MMMM` is `1. styczeń`). Its ordinal is "1.", its short weekdays have no period (`pon`, Intl `pon.`) and its minimal ones are capitalized (`Pn`, Intl `po`).                                                                                                        |
| `cs`    | `D MMMM`, `D MMMM YYYY`, `Do MMMM`, `Do`, `A`, `a` | Day.js's `cs` has no genitive (`1 leden`, Intl and Moment.js `1 ledna`), its ordinal is "1." and its meridiem is English (`AM`, Intl `DOP.`).                                                                                                                                                                                                                   |

<!-- cspell:enable -->

The same comparison against Moment.js's locale files is in the same test file.

## Plugins

### `yugajs/plugin/min-max`

`yuga.plug(minMax)` adds `yuga.min()` and `yuga.max()` (Day.js's `minMax`, tested against it and Moment.js) and `yuga.median()`:

| yugajs                               | Day.js | Notes                                                                                                                                                                                                   |
| ------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yuga.min(...a)` / `yuga.min([...])` | ✅     | The earliest, the same object (not a clone), the first on ties.                                                                                                                                         |
| `yuga.max(...a)` / `yuga.max([...])` | ✅     | The latest, the same object, the first on ties.                                                                                                                                                         |
| `yuga.median(...a)`                  | ➕     | The middle by time, the same object; with an even count the earlier of the two middle ones (never a mean). Equal instances keep their input order (the middle one of three equal inputs is the second). |

- Any invalid input makes the result invalid (the last invalid one, as in Day.js and Moment.js), and no input returns `null` (Day.js).
- Any parsable is accepted and read with `yuga(…)` (`yuga.max("2024-01-01", new Date())`), Day.js throws on non-instances. `undefined` is now and `null` is invalid, Day.js's `minMax` drops falsy inputs instead.

### `yugajs/plugin/locale-data`

`yuga.plug(localeData)` adds Day.js's `localeData` and `updateLocale` statics and installs `yugajs/extension/locale-data` (the `.localeData()` instance method; `longDateFormat` reads the templates of `yugajs/extension/localized-format`, install it too for the `LT`… format tokens). Tested against Day.js for `en` and `fr`, `de` and `ru` (plus names against `Intl`).

| Day.js                                                                                     | yugajs | Status | Notes                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------ | ------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dayjs.localeData()`                                                                       | same   | ✅     | The global locale's `months()`, `monthsShort()`, `weekdays()`, `weekdaysShort()`, `weekdaysMin()` (they ignore an argument), `firstDayOfWeek()`, `longDateFormat(token)`, `meridiem` and `ordinal`.       |
| `.localeData()`                                                                            | same   | ✅     | The same for the instance's locale; `months(instance)` and its siblings return that instance's name (`format("MMMM")`).                                                                                   |
| `dayjs.months()` / `monthsShort()`                                                         | same   | ✅     | Always a copy of the names.                                                                                                                                                                               |
| `dayjs.weekdays(localeOrder?)`, `weekdaysShort(localeOrder?)`, `weekdaysMin(localeOrder?)` | same   | ✅     | `localeOrder` starts on the locale's first day of the week.                                                                                                                                               |
| `dayjs.updateLocale(name, partial)`                                                        | same   | ✅     | Merges into a loaded locale (objects such as `formats` are merged, the rest is replaced) and returns it; `undefined` and no change for a locale that isn't loaded. Applies to new and existing instances. |

- `Intl` locales' names are getters on the locale, so they're replaced with plain properties. Replacing `months` or `monthsShort` also replaces the names used in a date (Russian's genitive), so `D MMMM` shows the new names.
- `longDateFormat` is `undefined` for tokens other than the localized ones (Day.js throws), and `l`, `ll`… give their short templates.
- `meridiem` of `en` is `"AM"` / `"PM"` (Day.js's is `undefined`), and `ordinal` has no brackets (`"1st"`, Day.js's `en` gives `"[1st]"`, the brackets are removed when formatting).
- `updateLocale` replaces the locale in `yuga.locales` with a new merged object (Day.js mutates it in place), so caches keyed by the locale start over; hold `yuga.locales[name]` again after an update. Locale names are lowercase (`updateLocale("EN-gb", …)` is `"en-gb"`; Day.js's are case-sensitive).

### `yugajs/plugin/duration`

`yuga.plug(duration)` adds Day.js's `duration` plugin: `yuga.duration(value, unit?)`, `yuga.isDuration(value)` and `instance.add(duration)` / `instance.subtract(duration)`. It is tested against Day.js (with `relativeTime` for `humanize`) for every constructor form, getter, `as*` total, `add` / `subtract`, `format`, `toISOString`, `humanize` and `instance.add(duration)`, with random inputs (`tests/unit/duration.test.ts`).

| Day.js                                                            | yugajs          | Status | Notes                                                                                                                                           |
| ----------------------------------------------------------------- | --------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `dayjs.duration(number, unit?)`, object, ISO 8601 string          | same            | ✅     | A number is balanced into parts, an object or string keeps its parts as given. A year is 365 days and a month 365 / 12 days.                    |
| `dayjs.duration(duration)`                                        | same            | ⚠️     | **Intentional:** a copy (Day.js gives `NaN`). Also takes a `Temporal.Duration`.                                                                 |
| `.years()` … `.milliseconds()`, `.get(unit)`                      | same            | ✅     | `weeks()` is the total over 7 days (truncated), `milliseconds()` the total modulo 1000.                                                         |
| `.asYears()` … `.asMilliseconds()`, `.as(unit)`, `.valueOf()`     | same            | ✅     |                                                                                                                                                 |
| `.add(value, unit?)`, `.subtract(…)`, `.clone()`, `.locale(name)` | same            | ✅     | `.locale()` without an argument returns the name.                                                                                               |
| `.format(template?)`, `.toISOString()`, `.toJSON()`               | same            | ⚠️     | **Intentional:** a missing part is `0` in `format` (Day.js prints "undefined"); a leading `-` of an ISO string negates it (Day.js ignores it).  |
| `.humanize(withSuffix?)`                                          | same            | ⚠️     | Months and years use the fixed lengths (Day.js measures them from today); an invalid duration is "Invalid Date" (Day.js: "a month").            |
| `instance.add(duration)`, `.subtract(duration)`                   | same            | ⚠️     | **Intentional:** weeks are added (Day.js drops them), and every part is added once (see difference 23).                                         |
| not in Day.js                                                     | `.toTemporal()` | ➕     | A `Temporal.Duration` of the parts. Whole years, months, weeks and days only (`RangeError` otherwise); time part fractions go to smaller parts. |

`humanize` reuses `relativeWords` of `yugajs/extension/relative-time`.

## Relative time extension

`yuga.extend(relativeTime, config?)` from `yugajs/extension/relative-time`, Day.js's `relativeTime` plugin.

| Day.js                                    | yugajs | Status | Notes                                                                                        |
| ----------------------------------------- | ------ | ------ | -------------------------------------------------------------------------------------------- |
| `.fromNow(withoutSuffix?)`, `.from(…)`    | same   | ✅     | Tested against Day.js at every threshold boundary, past and future, with and without suffix. |
| `.toNow(withoutSuffix?)`, `.to(…)`        | same   | ✅     | Same.                                                                                        |
| `{ thresholds, rounding }` plugin options | same   | ✅     | `thresholds` is `{ l, r, d }[]` (`d` is any unit); defaults and `Math.round` are Day.js's.   |
| Locale `relativeTime` object              | same   | ✅     | Strings with `%d` / `%s`, or functions; used instead of `Intl` when a locale has it.         |

`en` is Day.js's English ("a few seconds ago"). Other locales use `Intl.RelativeTimeFormat` with `numeric: "always"` ("il y a 2 heures"), and `withoutSuffix` uses `Intl.NumberFormat` long units ("2 heures"), since the relative format's parts can't drop the suffix. A custom locale `Intl` can't build uses the English strings. Differences from Day.js: invalid instances give the locale's `invalidDate` ("Invalid Date") rather than "NaN years ago", and Day.js's locales that ship their own `relativeTime` words (`en-gb`'s, "a few seconds ago") read from `Intl` here. `relativeWords(measure, locale, withoutSuffix?, config?)` is exported for reuse (a duration's `humanize`).

## Calendar extension

`yuga.extend(calendar)` from `yugajs/extension/calendar`, Day.js's `calendar` plugin.

| Day.js                                | yugajs | Status | Notes                                                                                                                   |
| ------------------------------------- | ------ | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `.calendar(referenceTime?, formats?)` | same   | ✅     | Tested against Day.js in every bucket and at each edge (a millisecond either side), with template and function formats. |
| Locale `calendar` object              | same   | ✅     | Wins over the words built from `Intl`; `formats` win over the locale's.                                                 |

The bucket is the float day difference from the start of the reference's day, in the instance's time zone (below -6 `sameElse`, below -1 `lastWeek`, below 0 `lastDay`, below 1 `sameDay`, below 2 `nextDay`, below 7 `nextWeek`, otherwise `sameElse`). `en` uses Day.js's templates exactly. Other locales are built from `Intl`, which has no joining words: "today", "tomorrow" and "yesterday" from `Intl.RelativeTimeFormat` (`numeric: "auto"`, capitalized), the weekday name for the days around, each followed by the locale's `LT`, and `L` for anything farther ("Demain 14:05", "samedi 14:05"). They read less naturally than Day.js's hand-written locale files ("Last" and "at" don't exist in `Intl`), a locale's own `calendar` object fixes that. The extension installs `localized-format` for `LT` and `L`.

## Array and object support extensions

`yuga.extend(arraySupport)` from `yugajs/extension/array-support` and `yuga.extend(objectSupport)` from `yugajs/extension/object-support`, Day.js's `arraySupport` and `objectSupport` plugins. Both wrap `yuga.$.parse`, and objectSupport wraps `set`, `add` and `subtract`, delegating to the previous ones for anything that isn't theirs. Compared against Day.js's plugins (including `utc`).

| Day.js                                               | yugajs     | Status | Notes                                                                                                                                                                                      |
| ---------------------------------------------------- | ---------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dayjs([2024, 4, 15, 10, 20, 30, 40])`               | same       | ✅     | The `Date` constructor's order, month 0-based. `[]` is now, `[2024]` is January 1st, missing parts are the start, overflow carries (`[2024, 13]`).                                         |
| `dayjs.utc([…])`                                     | same       | ✅     | Also `yuga.tz([…], zone)` and `yuga([…], { zone })`: the wall clock is read in the instance's time zone.                                                                                   |
| Years 0-99 in arrays and objects (read as 1900-1999) | as written | ⚠️     | See difference 20.                                                                                                                                                                         |
| `dayjs({ year, month, date, hour, … })`              | same       | ✅     | Day.js's unit names (`y`, `years`, `Month`), only plain objects (`constructor.name === "Object"`). `{}` is now.                                                                            |
| `day` / `d` in an object                             | same       | ✅     | The date of the month, as in Day.js (`set({ day })` is the weekday, as everywhere).                                                                                                        |
| Defaults of an object                                | same       | ✅     | Missing parts are the start, except that the ones above the greatest unit given are now (`{ hour: 10 }` is today at 10:00). Falsy values count as missing (`year: 0` is the current year). |
| `.set({ … })`, `.add({ … })`, `.subtract({ … })`     | same       | ✅     | Applied in the object's key order (`{ months: 1, days: 1 }` and `{ days: 1, months: 1 }` differ on January 30th).                                                                          |

"Now" in an object is read in the instance's time zone (Day.js reads the system's, or UTC for `dayjs.utc`).

## Plugin internals

Day.js plugins reach into the instance and its prototype. To run Day.js-style plugins unchanged, yugajs would need equivalents of:

| Day.js     | Status | What plugins use it for                                                                            |
| ---------- | ------ | -------------------------------------------------------------------------------------------------- |
| `$utils()` | ❌     | Unit normalizing, padding, month-difference and other helpers.                                     |
| `$g()`     | ❌     | Shared getter/setter used by the unit methods.                                                     |
| `$set()`   | ❌     | Mutating setter used inside `set`, `startOf` and plugins.                                          |
| `init()`   | ❌     | Re-reads the fields from `$d`. yugajs's equivalent is `yuga.$.cascade`, which reads `$e` and `$z`. |
| `parse()`  | ❌     | Overridden by parsing plugins such as `customParseFormat` and `utc`.                               |

yugajs exposes its internals through `yuga.$` (`zone`, `parse`, `handlers`, `preparse`, `parseFormatted`, `parseFormat`, `parseTokens`, `parseString`, `zoneOf`, `postformat`, `cascade`, `short`, `wall`, `fromWall`, `format`, `formatToken`, and `tokensMap` / `parseTwoDigitYear` with `custom-parse-format`) and `Yuga.create(epoch, zone?, locale?, temporal?)` instead, so Day.js plugins would need porting rather than running as-is.

Formatting plugins add tokens with `yuga.$.formatToken(token, (instance, locale) => …)`: Day.js plugins do it by wrapping `format`. A token that stands for a template in each locale (`LT`) formats it with the formatter it gets as its third argument, `format(instance, template, locale)` (`instance.format` would apply `postformat` to the inner result too).

Day.js plugins also wrap `parse`, `add` and `format` to take new inputs, each delegating to the one installed before it. yugajs extensions register on hooks that core calls instead, so the order they are installed in never changes a result and the inputs core reads itself skip them:

| Hook                                                                    | Called by             | Called for                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yuga.$.handlers.set(constructor, { parse })`                           | `yuga.$.parse`        | Parsables core doesn't read, by constructor (`Array` for any array, `Object` for plain objects), right before reading the rest as `new Date(…)` would. `array-support` and `object-support` use it.                                                                                                                  |
| `yuga.$.handlers.set(constructor, { add })`                             | `add` / `subtract`    | Objects, by constructor (`Object` for plain objects, a duration's class). `sign` is `-1` for `subtract`. Objects without one are read as numbers, as before. `object-support` and the `duration` plugin use it.                                                                                                      |
| `yuga.$.preparse = (input, config) => string`                           | `yuga.$.parse`        | String parsables, before they are read. `pre-parse-post-format` uses it.                                                                                                                                                                                                                                             |
| `yuga.$.parseFormatted = (input, config, zone) => number`               | `yuga.$.parse`        | Strings with a format (`config.format`, one or a list, and `config.strict`). Unset in core, where they're invalid. `custom-parse-format` sets it.                                                                                                                                                                    |
| `yuga.$.parseFormat = (format, config) => string`                       | `custom-parse-format` | Each format of a string parsable, before it's compiled. `localized-format` uses it to expand `L`, `LT`…                                                                                                                                                                                                              |
| `yuga.$.parseString = (input, config, timeZone) => number \| undefined` | `yuga.$.parse`        | Strings core can't read: before `Date` for strings Day.js's loose regex doesn't match, after it for strings in UTC or with an offset that `Date` finds invalid. `undefined` leaves the string to `Date`. `iso` uses it.                                                                                              |
| `yuga.$.zoneOf = (config) => string \| undefined`                       | `yuga.$.zone`         | Parsables that aren't objects, when the config has no `zone` and isn't `utc`. `iso` uses it for RFC 9557 annotations.                                                                                                                                                                                                |
| `yuga.$.postformat = (output, instance) => string`                      | `format`              | The result of `format`. `pre-parse-post-format` uses it. Tokens that format again (`LT`, `L`…) use the formatter `formatToken` hands them, so only the outermost result goes through it.                                                                                                                             |
| `(yuga.$.parseTokens ??= {})[token] = [pattern, apply]`                 | `custom-parse-format` | The format parsing tokens of extensions, unset until one adds a token. They come before the built-in tokens in the formats compiled after (without replacing them), and `apply(wall, raw, locale)` changes the parsed wall-clock values once the date is known (before `A` / `a`). `weeks` uses it for `w` and `ww`. |

A constructor has one handler, setting one replaces it. Strings, numbers, dates, instances, `Temporal.ZonedDateTime`s and `Temporal.Instant`s never reach `handlers`, and numbers never reach `add`. A parsable that has no handler and that the `Date` constructor throws on (a `bigint`, a `Temporal.PlainDate`) is invalid.

## Advanced format extension

`yugajs/extension/advanced-format` adds the rest of Day.js's `advancedFormat` tokens (`yuga.extend(advancedFormat)`), compared against Day.js with its `utc`, `timezone`, `weekOfYear`, `isoWeek` and `weekYear` plugins.

| Token  | Formats                                                         |
| ------ | --------------------------------------------------------------- |
| `X`    | Unix seconds                                                    |
| `x`    | Unix milliseconds                                               |
| `k kk` | The hour from 1 to 24                                           |
| `wo`   | The ordinal week of the locale (`20th`)                         |
| `gggg` | The year of the locale's week (Dec 30, 2024 is in 2025)         |
| `GGGG` | The year of the ISO week                                        |
| `z`    | The time zone's short name (`EDT`), always in `en-US`           |
| `zzz`  | The time zone's long name (`Eastern Daylight Time`), in `en-US` |

`z` of a `utc()` instance is `UTC`, Day.js's is the system's time zone name (it only knows the zone of `tz()`).

## Niche Day.js plugins

| Day.js plugin        | yugajs                                   | Notes                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bigIntSupport`      | `yugajs/extension/big-int-support`       | `yuga.extend(bigIntSupport)` reads `yuga(1715767200000n)` (epoch milliseconds), out of range is invalid. Without it a BigInt is invalid (Day.js throws). `yuga.unix(1715767200n)` works without it, in core.                                                                                                                 |
| `negativeYear`       | ⚠️ in the core                           | `"-002024-05-15"` and `"-002024-05-15T10:20+02:00"` parse and `YYYY` formats `"-002024"`. **Intentional:** as ISO 8601 rather than with `Date`: the wall clock in the instance's time zone or at the offset, see the parsing table and the year tokens.                                                                      |
| `buddhistEra`        | `yugajs/extension/buddhist-era`          | `yuga.extend(buddhistEra)` adds `BBBB` (the year plus 543, 4 digits) and `BB` (its last 2 digits) as format tokens, tested against Day.js. Calendars other than Buddhist are not covered, use `Intl` / `Temporal` for them.                                                                                                  |
| `preParsePostFormat` | `yugajs/extension/pre-parse-post-format` | `yuga.extend(preParsePostFormat)` runs the locale's `preparse` on string parsables (the config's locale, or the global one) and `postformat` on `format` results, tested against Day.js. `Intl` locales have none of them, register a locale object that does. `fromNow` and `toNow` don't apply `postformat` (Day.js does). |
| `badMutable`         | not planned                              | yugajs is immutable by design.                                                                                                                                                                                                                                                                                               |
| `isMoment`           | not planned                              | A Moment.js migration helper.                                                                                                                                                                                                                                                                                                |
| `devHelper`          | not planned                              | A Moment.js migration helper (it warns about deprecated usage).                                                                                                                                                                                                                                                              |

## Intentional differences

1. `toString()` returns the local string in the instance's time zone (Day.js's is `toUTCString()`).
2. Years `0000`–`0099` stay as written when parsing and setting (Day.js reads them as 1900–1999).
3. `diff` with an invalid date is `NaN` for every unit (Day.js gives `0` for months, quarters and years).
4. Lowercase `q` is a quarter (Day.js core treats it as milliseconds).
5. The literal text of a parsing format must match (Day.js and Moment.js skip separators).
6. In the repeated hour of a DST fall back, `startOf` / `endOf` of `h`, `m` and `s` keep the instance's offset (Moment.js); Day.js moves to the first occurrence. They are Temporal's `round` with `"floor"`: across a 30-minute offset change (Lord Howe) the hour starts at the top of the wall-clock hour (01:30+10:30 starts at 01:00+11:00).
7. `add("M")` into a DST gap on the 1st of the target month keeps the time (Moment.js); Day.js moves it forward (a bug).
8. Locale names come from `Intl` rather than locale files (see the table above).
9. `utcOffset()` of an invalid instance is `NaN` in every time zone (Day.js's `utc` plugin gives `0` in UTC).
10. Meridiems (`A` / `a`) parse case-insensitively against the locale's own words, and any other word is invalid (Day.js's `en` is case-sensitive and ignores unknown words).
11. `isToday()`, `isTomorrow()` and `isYesterday()` (the `yugajs/extension/is-today` extension) compare with today in the instance's time zone, like `isSame(…, "day")`. Day.js compares with `dayjs()` in the system's time zone, which differs for an instance in another time zone near midnight.
12. Weekday names (`dd` / `ddd` / `dddd`) are checked against the locale, unknown names are invalid (Day.js accepts any word).
13. `utcOffset(offset)` is exact across the DST changes of the system's time zone, and `"+05"` is `+05:00` (Day.js is an hour off, and gives an invalid date for `"+05"`).
14. `tz.setDefault(zone)` is the time zone of every new instance that doesn't set one (Day.js only uses it for `dayjs.tz`).
15. `offsetName()` is the name in the instance's time zone, `"UTC"` for UTC instances (Day.js gives the system's name for them), and throws a `RangeError` when invalid.
16. `weeks()` and `isoWeeks()` of `yugajs/extension/plural-get-set` are the ISO week, aliases of `week()` (Day.js's `weeks()` is the locale's week from `weekOfYear`).
17. `calendar()` (the `yugajs/extension/calendar` extension) in a locale without a `calendar` object is built from `Intl` ("Demain 14:05"), Day.js uses its hand-written locale files. It compares days in the instance's time zone, and a missing or empty format in a given `formats` or locale `calendar` is English's, the same as Day.js.
18. `localeData()` (`yugajs/plugin/locale-data`): `longDateFormat` of a non-localized token is `undefined` (Day.js throws), `meridiem` of `en` is `"AM"` / `"PM"` (Day.js's is `undefined`), `ordinal` has no brackets, and names are copies.
19. `updateLocale` replaces the locale object instead of mutating it, and locale names are case-insensitive (lowercase keys) while Day.js's are case-sensitive.
20. Years 0-99 in arrays and objects (the `yugajs/extension/array-support` and `yugajs/extension/object-support` extensions) stay as written, `[50, 0, 1]` is the year 50 (Day.js reads it as 1950, like the `Date` constructor). "Now" of an object is read in the instance's time zone.
21. `yuga.duration(duration)` is a copy of it, rebalanced from its milliseconds like Day.js's `clone` (Day.js gives `NaN`), `clone()` of an invalid duration stays invalid (Day.js gives a zero one), and `yuga.duration(temporal)` takes a `Temporal.Duration`.
22. `duration.format()` prints `0` for a part the duration doesn't have (Day.js prints "undefined", `duration({ minutes: 90 }).format("HH:mm")` is `"undefined:90"`).
23. `instance.add(duration)` and `subtract` add the duration's weeks (Day.js adds nothing for `duration({ weeks: 1 })`) and every part once (Day.js adds the total's milliseconds modulo 1000 on top of the seconds, `{ seconds: 0.5 }` adds a second).
24. `duration("-P1D")` is negative (Day.js ignores the sign), and `duration.humanize()` (with `relativeTime`'s thresholds) uses the fixed lengths of a month and a year, and gives "Invalid Date" for an invalid duration.
25. Text in brackets (`"[at] HH:mm"`) is literal up to 256 characters, in `format`, format parsing and `duration.format`. Day.js has no limit, but its regex scans to the end of the template from every unclosed `[` (quadratic, a 50,000-character template takes seconds); the limit keeps it linear.
26. `set` and the unit setters (`hour(n)`, `date(n)`, `month(n)`, …) keep the instance's offset in the repeated hour of a DST fall back when it is still valid for the new wall clock, like Temporal's `with` and Luxon: `minute(0)` of the second 01:30 is the second 01:00. Day.js and Moment.js give the first 01:00 (the earlier offset, through `Date`). `add` keeps the earlier offset, the same as Temporal's `add`, and `add(0, "day")` is the same instant (Day.js moves the second 01:30 to the first).
27. ISO 8601 expanded years (a sign and 6 digits, `-000001`, `+010000`), where Day.js uses `Date`:
    - Without an offset they parse as the wall clock in the instance's time zone (local, UTC or `tz`), the same as 4-digit years: `"-000001-01-01T10:00"` is exact in `yuga.utc` (Day.js is off by the system's local mean time, 4:56:02 in New York), and a date alone is midnight in that time zone (Day.js: UTC midnight). WebKit's `Date` reads `-000001` as the year 1.
    - With `Z` or an offset they parse at that offset, with the fraction read as ISO 8601 (`.5` is 500 ms, truncated to milliseconds), like 4-digit strings with an offset. Local strings keep Day.js's rule (`.5` is 5 ms).
    - `YYYY` writes years outside 0-9999 the same way (`-000001`, `-000100`, `+010000`), like `toISOString()` and Temporal, and the `YYYY` parse token reads them back. Day.js writes `"00-1"`, `"-100"` and `"10000"`.
    - `YY` is the last 2 digits of that year: `"01"` for -1 (Day.js `"-1"`, Moment.js `"-01"`) and `"05"` for 5, like Moment.js (Day.js `"5"`).
28. Leap seconds (`23:59:60`) are `23:59:59`, the same as Temporal (Day.js: the next minute, or invalid with `Z` or an offset in WebKit).
29. Lowercase `t` (after the date) and `z` are read the same in every engine (Day.js follows the engine's `Date`: Firefox and WebKit reject them).
30. Ordinal dates (`2024-136`) are invalid (Day.js reads them as `2025-01-06`). `yugajs/extension/iso` reads them, and week dates.
31. `toISOString(true)` keeps the instance's offset, the same as Moment.js (Day.js ignores the argument).
32. `yugajs/extension/iso` reads RFC 9557 strings (`2024-05-15T10:20:30+02:00[Europe/Paris]`, in that time zone), the basic format with an offset, `+02` and `+05:30:15` offsets and comma fractions, the same as Temporal (Day.js: invalid).

## What yugajs has that Day.js core doesn't

- Custom format parsing (`yuga(value, format, locale?)`) in `yugajs/extension/custom-parse-format`, Day.js's `customParseFormat` plugin, plus `X` / `x` and weekday names.
- UTC and time zones in core (Day.js's `utc` and `timezone` plugins, see [UTC & time zones](#utc--time-zones)), without building `Intl` formatters on hot paths.
- Native `Temporal` inputs and outputs: `yuga(zonedDateTime)` keeps its time zone, `yuga(instant)`, and `Temporal.PlainDate` / `PlainDateTime` with `yugajs/extension/plain-date-support`; `toTemporal()`, `toInstant()` and `toPlainDate()`.
- Every `Intl` locale without locale files.
- `week()` (ISO) and `quarter()` getters and setters, the `isoWeek` unit, and the `Do` and `Q` format tokens (plugins in Day.js).
- `isSameOrBefore` and `isSameOrAfter`, plugins in Day.js.
- `.isToday()`, `.isTomorrow()` and `.isYesterday()` in one extension, `yugajs/extension/is-today` (three plugins in Day.js, in the system's time zone, see the intentional differences).
- `diff(…, { exact: true })`, Temporal's calendar arithmetic.
- A readable `console.log` in Node.js (`Yuga<2024-05-15T10:20:30.040-04:00 America/New_York>`).
- Size: about 7 kB brotli for core, and under 2 kB more with `custom-parse-format`, versus 2.8 kB for Day.js core alone and 6.2 kB for Day.js core with the 8 plugins that add the same features (`customParseFormat`, `utc`, `timezone`, `advancedFormat`, `isoWeek`, `quarterOfYear`, `isSameOrBefore`, `isSameOrAfter`), before locale files.

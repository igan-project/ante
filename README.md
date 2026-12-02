# yugajs

⏳ yugajs is an immutable date / time / locale library built on Temporal and Intl, a modern ESM alternative to Day.js (and Moment.js) with the same API.

Named after _yuga_ (युग), Sanskrit for an age of time, and a throw in the ancient Indian dice game.

It has the API of [Day.js](https://day.js.org) core (and the parts of its plugins most apps load), built on the native [`Temporal`](https://tc39.es/proposal-temporal/) API, with time zones and every `Intl` locale included. See [Day.js parity](./docs/dayjs-parity.md) for every API and difference.

The [reports page](https://vitest.igan.dev/yuga/) has the latest tests, benchmarks against Day.js, Moment.js and Luxon, and a map of the bundle size, from every push to `main`.

## Install

```sh
pnpm add yugajs
```

## Requirements

yugajs is ESM-only (`import`, no `require`) and uses the native [`Temporal`](https://tc39.es/proposal-temporal/) and `Intl` APIs. It doesn't bundle or detect polyfills: where an API is missing, load its polyfill once, before Yuga, at the entry of your app.

| API                       | Native in                                                    | Polyfill                                                                                                             |
| ------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `Temporal`                | Node.js 26+, Chromium 159, Firefox 159, Safari (WebKit) 27.2 | [`temporal-polyfill`](https://www.npmjs.com/package/temporal-polyfill) (`temporal-polyfill/global`)                  |
| `Intl.Locale#getWeekInfo` | Node.js 26+, Chromium 159, Firefox 159, Safari (WebKit) 27.2 | [`@formatjs/intl-locale`](https://www.npmjs.com/package/@formatjs/intl-locale) (`@formatjs/intl-locale/polyfill.js`) |

The browser versions are the ones the test suite runs on, earlier versions may have them too. Node.js 22 and 24, older browsers and other runtimes without them need the polyfills:

```ts
// The entry of your app, before anything imports yugajs.
import "temporal-polyfill/global"; // Defines `globalThis.Temporal` only when it's missing.
import "@formatjs/intl-locale/polyfill.js"; // Only installs itself when `getWeekInfo` is missing.
import { yuga } from "yugajs";
```

- **`Temporal`** is needed by everything: parsing, time zones and every instance's `$Temporal`. Without it, importing works but creating an instance throws.
- **`Intl.Locale#getWeekInfo`** is only needed by locales built from a language tag (`yuga().locale("fr")`), which read their first day of the week from it. Engines with only the older `weekInfo` getter (Chrome 99–129, Safari 17) need the polyfill too. A registered custom locale with its own `weekStart` doesn't need it:

  ```ts
  yuga.locale("en-work", {
    name: "en-work",
    months: ["January", "February" /* … */],
    weekdays: ["Sunday", "Monday" /* … */],
    weekStart: 1, // Monday.
    ordinal: (n) => `${n}.`,
  });
  ```

The unit tests also run in Chromium, Firefox and WebKit (`pnpm test:browser`, with Playwright) in CI.

## Usage

```ts
import { yuga } from "yugajs";

// Parsing: now, dates, numbers, ISO 8601 and Day.js's loose strings, Temporal values.
yuga();
yuga("2024-05-15 10:20");
yuga("15/05/2024", "DD/MM/YYYY");
yuga("15 mai 2024", "D MMMM YYYY", "fr");
yuga("2024-05-15 10:20", { utc: true });
yuga(Temporal.Now.zonedDateTimeISO("Asia/Tokyo"));

// Get & set, immutable.
yuga("2024-01-31").month(1).date(); // 29
yuga().year(2030).hour(9);

// Manipulate.
yuga("2024-01-31").add(1, "month"); // 2024-02-29
yuga().subtract(2, "weeks").startOf("week"); // Sunday in `en`, Monday in `en-gb`
yuga().endOf("month");

// Query and diff.
yuga("2024-05-13").isSame("2024-05-12", "week"); // true
yuga("2024-05-15").diff("2024-01-31", "month", true); // 3.48…

// Format, in any Intl locale.
yuga("2024-05-15").format("dddd, MMMM Do YYYY"); // "Wednesday, May 15th 2024"
yuga("2024-05-15").locale("fr").format("dddd D MMMM"); // "mercredi 15 mai"
yuga.locale("de"); // The global locale of new instances.

// Time zones.
yuga.tz("2024-05-15 10:20", "Asia/Tokyo"); // 10:20 in Tokyo
yuga().tz("America/New_York").hour();
yuga().utc().format(); // "2024-05-15T10:20:00Z"

// Temporal.
yuga().toTemporal(); // Temporal.ZonedDateTime
yuga().toInstant();
yuga().toPlainDate();
```

In Node.js, `console.log(yuga())` prints `Yuga<2024-05-15T10:20:30.040-04:00 America/New_York>`.

## Size

6.97 kB minified and brotlied, everything included (parsing formats, time zones, Intl locales). Day.js core is 2.8 kB, and 6.4 kB with the 9 plugins that add the same features, before locale files.

## Performance

yugajs keeps `Temporal` off the hot paths: the system's time zone and UTC are read off `Date`, other time zones use offsets cached between transitions, and unit fields are computed lazily on the first read. Operations per second on Node.js 26 (`pnpm bench`, higher is better):

| Operation                             | yugajs | Day.js | Moment.js | Luxon |
| ------------------------------------- | -----: | -----: | --------: | ----: |
| `yuga(date)`                          |  30.7M |  15.2M |      6.2M |  4.4M |
| `yuga(isoString)`                     |   7.4M |   5.8M |      306K |  742K |
| `yuga(value, "YYYY-MM-DD hh:mm A")`   |   2.5M |   785K |      449K |  208K |
| `.year()`, `.month()`, `.date()`      |  36.6M |  25.5M |     17.8M | 34.9M |
| `.month(0)`                           |   6.8M |   555K |      4.8M |  3.0M |
| `.add(1, "M")`                        |   7.2M |   567K |      2.4M |  786K |
| `.startOf("month")`                   |   5.3M |   3.3M |      3.4M |  2.1M |
| `.isBefore(other)`                    |  37.5M |   3.1M |     23.2M | 11.5M |
| `.isSame(other, "month")`             |   4.9M |   810K |      1.9M |  272K |
| `.diff(other, "M")`                   |   3.2M |   229K |      665K |  307K |
| `.format("dddd, MMMM D YYYY h:mm A")` |   9.6M |   652K |      2.8M |  1.4M |
| `.tz("Europe/Berlin")`                |  32.2M |    40K |         — |  392K |
| `.add(1, "d")` in `Europe/Berlin`     |  16.9M |   1.9M |         — |  166K |

Day.js runs with its `customParseFormat`, `utc`, `timezone`, `advancedFormat`, `weekOfYear`, `isoWeek`, `quarterOfYear`, `isSameOrBefore` and `isSameOrAfter` plugins (Moment.js without `moment-timezone`). Every function and getter is benchmarked in `benchmarks/`, by area, in several scenarios (time zones, units, inputs, locales, invalid instances, cold caches). The [reports page](https://vitest.igan.dev/yuga/) has all of them, from the latest run on `main`.

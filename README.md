# Ante.js

⏪ Ante is an immutable date / time / locale library alternative to Moment.js (or Day.js)

It has the API of [Day.js](https://day.js.org) core (and the parts of its plugins most apps load), built on the native [`Temporal`](https://tc39.es/proposal-temporal/) API, with time zones and every `Intl` locale included. See [Day.js parity](./docs/dayjs-parity.md) for every API and difference.

## Requirements

Ante is ESM-only and uses the native [`Temporal`](https://tc39.es/proposal-temporal/) and `Intl` APIs, no polyfill is bundled.

- **`Temporal`**: native in Node.js 26+. Elsewhere, load [`temporal-polyfill`](https://www.npmjs.com/package/temporal-polyfill) once, before Ante, at the entry of your app:

  ```ts
  import "temporal-polyfill/global"; // Defines `globalThis.Temporal` when it is missing.
  import { ante } from "antejs";
  ```

- **`Intl.Locale#getWeekInfo`**: locales built from a language tag (`ante().locale("fr")`) read their first day of the week from it. Chromium 159, Firefox 159 and WebKit 27.2 (Safari) all have it. Older browsers may not; [`@formatjs/intl-locale/polyfill.js`](https://www.npmjs.com/package/@formatjs/intl-locale) adds it. A registered custom locale with its own `weekStart` doesn't need it:

  ```ts
  ante.locale("en-work", {
    name: "en-work",
    months: ["January", "February" /* … */],
    weekdays: ["Sunday", "Monday" /* … */],
    weekStart: 1, // Monday.
    ordinal: (n) => `${n}.`,
  });
  ```

## Usage

```ts
import { ante } from "antejs";

// Parsing: now, dates, numbers, ISO 8601 and Day.js's loose strings, Temporal values.
ante();
ante("2024-05-15 10:20");
ante("15/05/2024", "DD/MM/YYYY");
ante("15 mai 2024", "D MMMM YYYY", "fr");
ante("2024-05-15 10:20", { utc: true });
ante(Temporal.Now.zonedDateTimeISO("Asia/Tokyo"));

// Get & set, immutable.
ante("2024-01-31").month(1).date(); // 29
ante().year(2030).hour(9);

// Manipulate.
ante("2024-01-31").add(1, "month"); // 2024-02-29
ante().subtract(2, "weeks").startOf("week"); // Sunday in `en`, Monday in `en-gb`
ante().endOf("month");

// Query and diff.
ante("2024-05-13").isSame("2024-05-12", "week"); // true
ante("2024-05-15").diff("2024-01-31", "month", true); // 3.48…

// Format, in any Intl locale.
ante("2024-05-15").format("dddd, MMMM Do YYYY"); // "Wednesday, May 15th 2024"
ante("2024-05-15").locale("fr").format("dddd D MMMM"); // "mercredi 15 mai"
ante.locale("de"); // The global locale of new instances.

// Time zones.
ante.tz("2024-05-15 10:20", "Asia/Tokyo"); // 10:20 in Tokyo
ante().tz("America/New_York").hour();
ante().utc().format(); // "2024-05-15T10:20:00Z"

// Temporal.
ante().toTemporal(); // Temporal.ZonedDateTime
ante().toInstant();
ante().toPlainDate();
```

In Node.js, `console.log(ante())` prints `Ante<2024-05-15T10:20:30.040-04:00 America/New_York>`.

## Size

5.7 KB minified and brotlied, everything included (parsing formats, time zones, Intl locales). Day.js core is 2.8 KB, and 6.4 KB with the 9 plugins that add the same features, before locale files.

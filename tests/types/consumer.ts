/*
 * Type-checks code the way an app writes it against the published types (`pnpm typescript:dist`).
 * The augmentations in `src/declarations` only reach apps through the references in
 * `dist/index.d.ts`, which the repository's own tsconfig doesn't see.
 */
import { yuga, type Yuga } from "yugajs";
import { customParseFormat } from "yugajs/extension/custom-parse-format";
import { duration } from "yugajs/plugin/duration";

yuga.extend(customParseFormat);
yuga.plug(duration);

// `Locale` (src/declarations/locale.d.ts).
const locale: yuga.Locale = {
  name: "en-work",
  months: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  weekStart: 1,
  ordinal: (n) => `${n}.`,
};

yuga.locale("en-work", locale);

// `Fields` (src/declarations/fields.d.ts). An instance is a `Yuga`, the class, like Day.js's `Dayjs`.
const day: Yuga = yuga("15/05/2024", "DD/MM/YYYY");
const same: yuga.Yuga = day;
const epoch: number = same.$e;
const year: number = day.year();

// `Utils` (src/declarations/utils.d.ts).
yuga.$.formatToken("Q", (instance) => instance.quarter());

yuga.duration({ hours: 1, minutes: 30 }).asMinutes();

export { epoch, year };

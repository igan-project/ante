import { yuga } from "yugajs";

/**
 * The formatters of each time zone's names (the system's is `""`), building one is slow.
 */
const formatters: Record<string, Intl.DateTimeFormat> = Object.create(null);

/**
 * The name of an instance's time zone in `en-US` (`EDT`, `Eastern Daylight Time`), the same as
 * Day.js's `offsetName`.
 *
 * NOTE: `Intl` falls back to the offset (`GMT+9`) for zones without a short name, as in Day.js.
 */
// NOTE: This can switch to `instance.offsetName()` once #87 is merged. A formatter per zone and
// length, the names are read for each instance (exact, not cached by offset).
const zoneName = (instance: yuga.Yuga, style: "short" | "long"): string =>
  (formatters[`${style}|${instance.$zone ?? ""}`] ??= new Intl.DateTimeFormat("en-US", {
    timeZone: instance.$zone,
    timeZoneName: style,
  }))
    .formatToParts(instance.$epoch)
    .find(({ type }) => type === "timeZoneName")!.value;

/**
 * The week of the year in the instance's locale (the core's `w`).
 */
const localeWeek = (instance: yuga.Yuga, { weekStart, yearStart }: yuga.Locale): number =>
  yuga.$.weekOfYear(instance, weekStart ?? 0, yearStart ?? 1);

/**
 * The year a week belongs to, derived from its number: week 1 in December is the next year's, a
 * week of 52 or more in January the previous year's.
 */
// NOTE: The same as `weekYear` of `yugajs/extension/weeks`, kept here so extensions stay independent.
const weekYear = ({ y, M }: yuga.Yuga, week: number): number =>
  M === 11 && week === 1 ? y + 1 : M === 0 && week > 51 ? y - 1 : y;

/**
 * Day.js's `advancedFormat` tokens that the core doesn't format (`Q`, `Do`, `w`, `ww`, `W` and `WW`
 * are in the core):
 *
 * - `X` Unix seconds, `x` Unix milliseconds.
 * - `k` `kk` the hour from 1 to 24.
 * - `wo` the ordinal week of the locale.
 * - `gggg` the year of the locale's week, `GGGG` the year of the ISO week.
 * - `z` the short time zone name, `zzz` the long one (always in `en-US`).
 */
export const advancedFormat: yuga.Extension<void> = () => {
  yuga.$.formatToken("X", ({ $epoch }) => Math.floor($epoch / 1e3));
  yuga.$.formatToken("x", ({ $epoch }) => $epoch);
  yuga.$.formatToken("k", ({ h }) => h || 24);
  yuga.$.formatToken("kk", ({ h }) => String(h || 24).padStart(2, "0"));
  // NOTE: Day.js-style locales wrap ordinals in brackets (`[20th]`), the same as `Do`.
  yuga.$.formatToken("wo", (instance, locale) =>
    String(locale.ordinal(localeWeek(instance, locale), "W")).replace(/^\[|]$/g, "")
  );
  yuga.$.formatToken("gggg", (instance, locale) =>
    weekYear(instance, localeWeek(instance, locale))
  );
  yuga.$.formatToken("GGGG", (instance) => weekYear(instance, yuga.$.weekOfYear(instance, 1, 4)));
  yuga.$.formatToken("z", (instance) => zoneName(instance, "short"));
  yuga.$.formatToken("zzz", (instance) => zoneName(instance, "long"));
};

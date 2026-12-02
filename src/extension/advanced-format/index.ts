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
// TODO: Use `.offsetName()` once the time zone plugin has it (#38).
const zoneName = (instance: yuga.Yuga, style: "short" | "long"): string =>
  (formatters[`${style}|${instance.$zone ?? ""}`] ??= new Intl.DateTimeFormat("en-US", {
    timeZone: instance.$zone,
    timeZoneName: style,
  }))
    .formatToParts(instance.$epoch)
    .find(({ type }) => type === "timeZoneName")!.value;

/**
 * The year of the week an instance is in, given the week of the year (`gggg` is the locale's,
 * `GGGG` the ISO one).
 *
 * NOTE: Only the first days of January and the last of December are in another year's week.
 */
// TODO: Use the shared week-year helper once the weeks extension has it (#66).
const weekYear = ({ y, M }: yuga.Yuga, week: number): number =>
  M === 11 && week === 1 ? y + 1 : M === 0 && week >= 52 ? y - 1 : y;

/**
 * The week of the year in the instance's locale (the core's `w`).
 */
const localeWeek = (instance: yuga.Yuga): number => +instance.format("w");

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
  yuga.$.formatToken("wo", (instance, locale) => String(locale.ordinal(localeWeek(instance), "W")));
  yuga.$.formatToken("gggg", (instance) => weekYear(instance, localeWeek(instance)));
  yuga.$.formatToken("GGGG", (instance) => weekYear(instance, instance.week()));
  yuga.$.formatToken("z", (instance) => zoneName(instance, "short"));
  yuga.$.formatToken("zzz", (instance) => zoneName(instance, "long"));
};

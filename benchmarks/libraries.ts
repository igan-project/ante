import { ante } from "@igan/ante";
import dayjs from "dayjs";
import "dayjs/locale/fr.js";
import advancedFormat from "dayjs/plugin/advancedFormat.js";
import customParseFormat from "dayjs/plugin/customParseFormat.js";
import isoWeek from "dayjs/plugin/isoWeek.js";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter.js";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore.js";
import quarterOfYear from "dayjs/plugin/quarterOfYear.js";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";
import weekOfYear from "dayjs/plugin/weekOfYear.js";
import { DateTime } from "luxon";
import moment from "moment";
import "moment/locale/fr.js";
import type { TestContext } from "vitest";

// NOTE: Day.js core lacks these, its own plugins (shipped in the `dayjs` package) add them.
for (const plugin of [
  customParseFormat,
  utc,
  timezone,
  advancedFormat,
  weekOfYear,
  isoWeek,
  quarterOfYear,
  isSameOrBefore,
  isSameOrAfter,
]) {
  dayjs.extend(plugin);
}

// NOTE: Loading a Moment.js locale makes it the global one.
moment.locale("en");

/**
 * NOTE: Vitest turns module exports into getters, destructure these once outside of the benchmarked
 * functions so the getter isn't part of the measurement.
 */
export const libraries: {
  ante: typeof ante;
  dayjs: typeof dayjs;
  DateTime: typeof DateTime;
  moment: typeof moment;
} = { ante, dayjs, DateTime, moment };

export const fixtures: {
  iso: string;
  date: Date;
  later: Date;
  zone: string;
  monthEnd: Date;
  dstDay: Date;
} = {
  iso: "2024-05-15T10:20:30.000Z",
  date: new Date(2024, 4, 15, 10, 20, 30, 40),
  later: new Date(2024, 4, 16, 10, 20, 30, 40),
  // NOTE: A time zone other than the system's, with DST.
  zone: "Europe/Berlin",
  monthEnd: new Date(2024, 0, 31, 10, 20, 30, 40),
  // NOTE: The day before the US springs forward, a DST day in the system time zone of the US.
  dstDay: new Date(2024, 2, 9, 2, 30),
};

/**
 * A benchmark comparing the libraries that have an equivalent (keyed by name: antejs, dayjs, luxon
 * and moment), in a short time so the whole suite stays fast. Libraries without an equivalent are
 * left out, a single one runs on its own.
 */
export const compare =
  (fns: Record<string, () => unknown>, time = 50) =>
  async ({ bench }: TestContext): Promise<void> => {
    const [first, ...rest] = Object.entries(fns).map(([name, fn]) => bench(name, fn));

    if (!first) return;
    if (rest.length) await bench.compare(first, ...rest, { time });
    else await first.run({ time });
  };

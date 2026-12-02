import { yuga } from "yugajs";
import { customParseFormat as yugaCustomParseFormat } from "yugajs/extension/custom-parse-format";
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
import { DateTime, Settings } from "luxon";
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

// NOTE: The same as Day.js, yugajs reads formats with its `custom-parse-format` extension.
yuga.extend(yugaCustomParseFormat);

// NOTE: Loading a Moment.js locale makes it the global one.
moment.locale("en");

/**
 * NOTE: Vitest turns module exports into getters, destructure these once outside of the benchmarked
 * functions so the getter isn't part of the measurement.
 */
export const libraries: {
  yuga: typeof yuga;
  dayjs: typeof dayjs;
  DateTime: typeof DateTime;
  Settings: typeof Settings;
  moment: typeof moment;
} = { yuga, dayjs, DateTime, Settings, moment };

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
 * A benchmark comparing the libraries that have an equivalent (keyed by name: yugajs, dayjs, luxon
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

/**
 * The number of calls in each sample of a `batch` benchmark.
 */
const calls = 100;

/**
 * A function calling another `calls` times.
 *
 * NOTE: Every batch shares this one loop, warmed below with more functions than V8 can inline at a
 * call site, so each call stays a real call: an inlined getter could otherwise be hoisted out of
 * the loop and run once. The call costs the same for every library.
 */
const repeat =
  (fn: () => unknown): (() => unknown) =>
  () => {
    let result: unknown;

    for (let index = 0; index < calls; index++) result = fn();

    return result;
  };

for (const fn of [() => 0, () => "", () => null, () => ({}), () => [], () => true]) repeat(fn)();

/**
 * The same as `compare`, for operations too fast to time one at a time (a few nanoseconds against
 * the timer's ~25 ns per sample): each sample makes `calls` calls, the times are per 100 calls.
 */
export const batch = (
  fns: Record<string, () => unknown>,
  time?: number
): ((context: TestContext) => Promise<void>) =>
  compare(Object.fromEntries(Object.entries(fns).map(([name, fn]) => [name, repeat(fn)])), time);

/**
 * A benchmark function compiled from its own source, where `$` is the given value.
 *
 * NOTE: Closures created in a loop share their type feedback in V8, so the cases of a loop that
 * reads a different property each (`date[name]()`) slow each other down (the accesses become
 * polymorphic). Each compiled function has its own.
 */
export const compile = (source: string, value: unknown): (() => unknown) =>
  (<($: unknown) => () => unknown>new Function("$", `return () => ${source}`))(value);

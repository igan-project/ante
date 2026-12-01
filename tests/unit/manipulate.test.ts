import { Ante, ante } from "@/index.js";
import { valueOfStartOf } from "@/manipulate.js";
import dayjs from "dayjs";
import moment from "moment";
import utc from "dayjs/plugin/utc.js";
import { describe, expect, it } from "vitest";

dayjs.extend(utc);

// NOTE: Day.js's `UnitType` doesn't include every spelling its runtime accepts.
const loose = (unit: string) => unit as dayjs.ManipulateType & dayjs.OpUnitType;

const values = [
  "2024-01-31 10:20:30.040",
  "2024-02-29 23:59:59.999",
  "2024-05-15 00:00",
  "2023-12-31 12:00",
  // NOTE: DST in New York, 02:00-03:00 is skipped on 2024-03-10 and 01:00-02:00 repeats on 2024-11-03.
  "2024-03-09 02:30",
  "2024-03-10 01:30",
  "2024-03-10 12:00",
  "2024-11-02 01:30",
  "2024-11-03 01:30",
  "2024-11-03 12:00",
  "1969-12-31 23:59:59.500",
];

/**
 * An `en` locale whose weeks start on another day (0 is Sunday).
 */
const weekStarting = (weekStart: number): ante.Locale => ({
  ...ante.en,
  name: `week-${weekStart}`,
  weekStart,
});

/**
 * A seeded pseudo-random generator (mulberry32), the property checks are deterministic.
 */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Epoch milliseconds between 1971 and 2037, half of them on the edges of months and DST (the last
 * days of a month and the hours 00:00-03:59).
 */
const samples = (seed: number, count: number) => {
  const next = random(seed);
  const int = (max: number) => Math.floor(next() * max);

  return Array.from({ length: count }, (_, index) =>
    index % 2
      ? new Date(
          1971 + int(66),
          int(12),
          28 + int(4),
          int(4),
          int(60),
          int(60),
          int(1000)
        ).getTime()
      : Math.floor(31536e6 + next() * 2e12)
  );
};

/**
 * The ISO date of an instance (`YYYY-MM-DD`, years 0-99 included).
 */
const ymd = (instance: ante.Ante) =>
  (instance.$Temporal as Temporal.ZonedDateTime).toPlainDate().toString();

/**
 * Wall-clock values in a time zone other than the system's.
 */
const zoned = (wall: string, zone: string) =>
  ante(Temporal.PlainDateTime.from(wall).toZonedDateTime(zone));

describe("Manipulate", () => {
  describe("add & subtract", () => {
    const amounts = [1, -1, 0, 13, -25, 1.5, -1.5, 0.4, 2.6];
    const units = [
      "ms",
      "millisecond",
      "s",
      "seconds",
      "m",
      "minute",
      "h",
      "Hours",
      "d",
      "day",
      "w",
      "WEEKS",
      "M",
      "month",
      "y",
      "Year",
    ];

    it.each(values.flatMap((value) => units.map((unit) => [value, unit] as const)))(
      "should add to %s in %s",
      (value, unit) => {
        const instance = ante(value);
        const expected = dayjs(value);

        for (const amount of amounts) {
          expect(+instance.add(amount, unit as ante.Unit)).toBe(+expected.add(amount, loose(unit)));
          expect(+instance.subtract(amount, unit as ante.Unit)).toBe(
            +expected.subtract(amount, loose(unit))
          );
        }
      }
    );

    it("should clamp months and years to the end of the month", () => {
      expect(+ante("2024-01-31").add(1, "M")).toBe(+dayjs("2024-01-31").add(1, "M"));
      expect(ante("2024-01-31").add(1, "M").date()).toBe(29);
      expect(ante("2023-01-31").add(1, "month").date()).toBe(28);
      expect(ante("2024-02-29").add(1, "y").date()).toBe(28);
      expect(+ante("2024-02-29").add(1, "y")).toBe(+dayjs("2024-02-29").add(1, "y"));
      expect(+ante("2024-02-29").add(4, "y")).toBe(+dayjs("2024-02-29").add(4, "y"));
      expect(+ante("2024-03-31").subtract(1, "M")).toBe(+dayjs("2024-03-31").subtract(1, "M"));
      expect(+ante("2024-10-31").add(4, "M")).toBe(+dayjs("2024-10-31").add(4, "M"));
    });

    it("should treat a missing or unknown unit as milliseconds", () => {
      const instance = ante("2024-05-15");
      const expected = dayjs("2024-05-15");

      expect(+instance.add(5)).toBe(+expected.add(5));
      expect(+instance.add(5, "foo" as ante.Unit)).toBe(+expected.add(5, loose("foo")));
      expect(+instance.add(1.9)).toBe(+expected.add(1.9));
      expect(+instance.add(-1.9)).toBe(+expected.add(-1.9));
    });

    it("should coerce numeric strings", () => {
      const instance = ante("2024-05-15");

      expect(+instance.add("2" as unknown as number, "d")).toBe(
        +dayjs("2024-05-15").add("2" as unknown as number, "d")
      );
      expect(+instance.subtract("2" as unknown as number, "M")).toBe(
        +dayjs("2024-05-15").subtract("2" as unknown as number, "M")
      );
    });

    it("should add quarters as 3 months (Day.js core adds 1 ms)", () => {
      expect(+ante("2024-11-30").add(1, "q")).toBe(+dayjs("2024-11-30").add(3, "M"));
      expect(+ante("2024-05-31").subtract(1, "quarter")).toBe(
        +dayjs("2024-05-31").subtract(3, "M")
      );
    });

    it("should add dates as days (Day.js core adds 1 ms)", () => {
      expect(+ante("2024-05-15").add(2, "D")).toBe(+dayjs("2024-05-15").add(2, "d"));
      expect(+ante("2024-05-15").add(2, "date")).toBe(+dayjs("2024-05-15").add(2, "d"));
    });

    it("should keep the wall clock for days and the absolute time for hours across DST", () => {
      const instance = ante("2024-03-09 12:00");

      expect(instance.add(1, "d").hour()).toBe(12);
      expect(instance.add(24, "h").hour()).toBe(13);
      expect(ante("2024-03-09 02:30").add(1, "d").hour()).toBe(3);
    });

    it("should keep invalid instances invalid", () => {
      for (const unit of ["ms", "h", "d", "w", "M", "q", "y"] as const) {
        expect(ante(null).add(1, unit).isValid()).toBe(false);
        expect(ante(null).subtract(1, unit).isValid()).toBe(false);
      }
      expect(ante("2024-05-15").add(Number.NaN, "d").isValid()).toBe(
        dayjs("2024-05-15").add(Number.NaN, "d").isValid()
      );
      expect(ante("2024-05-15").add(1e20, "ms").isValid()).toBe(
        dayjs("2024-05-15").add(1e20, "ms").isValid()
      );
    });

    it("should not mutate the instance", () => {
      const instance = ante("2024-05-15 10:20");
      const result = instance.add(1, "M");

      expect(result).not.toBe(instance);
      expect(+instance).toBe(+ante("2024-05-15 10:20"));
      expect(instance.month()).toBe(4);
    });

    it("should match Day.js in UTC", () => {
      for (const value of values) {
        const instance = new Ante({ parsable: value, utc: true });
        const expected = dayjs.utc(value);

        for (const unit of ["h", "d", "w", "M", "y"] as const) {
          expect(+instance.add(1, unit)).toBe(+expected.add(1, unit));
          expect(instance.add(1, unit).$zone).toBe("UTC");
        }
      }
    });

    it("should keep a non-system time zone", () => {
      // NOTE: Berlin skips 02:00-03:00 on 2024-03-31.
      const instance = zoned("2024-03-30T02:30", "Europe/Berlin");
      const temporal = Temporal.ZonedDateTime.from("2024-03-30T02:30[Europe/Berlin]");

      expect(instance.add(1, "d").$zone).toBe("Europe/Berlin");
      expect(+instance.add(1, "d")).toBe(temporal.add({ days: 1 }).epochMilliseconds);
      expect(instance.add(1, "d").hour()).toBe(3);
      expect(+instance.add(1, "w")).toBe(temporal.add({ weeks: 1 }).epochMilliseconds);
      expect(+instance.add(25, "h")).toBe(temporal.add({ hours: 25 }).epochMilliseconds);

      const end = zoned("2024-01-31T10:00", "Europe/Berlin");

      expect(+end.add(1, "M")).toBe(
        Temporal.ZonedDateTime.from("2024-01-31T10:00[Europe/Berlin]").add({ months: 1 })
          .epochMilliseconds
      );
      expect(+end.add(-13, "M")).toBe(
        Temporal.ZonedDateTime.from("2024-01-31T10:00[Europe/Berlin]").add({ months: -13 })
          .epochMilliseconds
      );
    });
  });

  describe("startOf & endOf", () => {
    const units = [
      "y",
      "year",
      "M",
      "Months",
      "w",
      "week",
      "d",
      "day",
      "D",
      "date",
      "h",
      "hour",
      "m",
      "minute",
      "s",
      "second",
      "ms",
      "foo",
    ];

    it.each(values.flatMap((value) => units.map((unit) => [value, unit] as const)))(
      "should get the start and end of %s in %s",
      (value, unit) => {
        const instance = ante(value);
        const expected = dayjs(value);

        expect(+instance.startOf(unit as ante.Unit)).toBe(+expected.startOf(loose(unit)));
        expect(+instance.endOf(unit as ante.Unit)).toBe(+expected.endOf(loose(unit)));
        expect(valueOfStartOf(instance, unit as ante.Unit)).toBe(+expected.startOf(loose(unit)));
      }
    );

    it("should match Day.js in UTC", () => {
      for (const value of values) {
        const instance = new Ante({ parsable: value, utc: true });
        const expected = dayjs.utc(value);

        for (const unit of ["y", "M", "w", "d", "h", "m", "s"] as const) {
          expect(+instance.startOf(unit)).toBe(+expected.startOf(unit));
          expect(+instance.endOf(unit)).toBe(+expected.endOf(unit));
        }
      }
    });

    it("should start weeks on the provided week start", () => {
      // NOTE: 2024-05-15 is a Wednesday.
      const instance = ante("2024-05-15 10:20");

      expect(instance.startOf("w").date()).toBe(12);
      expect(instance.locale(weekStarting(1)).startOf("w").date()).toBe(13);
      expect(instance.locale(weekStarting(3)).startOf("w").date()).toBe(15);
      expect(instance.locale(weekStarting(4)).startOf("w").date()).toBe(9);
      expect(instance.locale(weekStarting(6)).startOf("w").date()).toBe(11);
      expect(+instance.locale(weekStarting(1)).endOf("w")).toBe(
        +new Date(2024, 4, 19, 23, 59, 59, 999)
      );
      expect(+ante("2024-05-12").locale(weekStarting(1)).startOf("w")).toBe(+new Date(2024, 4, 6));
      // NOTE: Across months and years.
      expect(+ante("2025-01-02").startOf("w")).toBe(+new Date(2024, 11, 29));
      expect(+ante("2024-12-30").endOf("w")).toBe(+new Date(2025, 0, 4, 23, 59, 59, 999));
    });

    it("should start ISO weeks on Monday", () => {
      const instance = ante("2024-05-19 10:20");

      expect(+instance.startOf("isoWeek")).toBe(+new Date(2024, 4, 13));
      expect(+instance.endOf("isoWeek")).toBe(+new Date(2024, 4, 19, 23, 59, 59, 999));
      expect(+instance.startOf("isoWeeks" as "isoWeek")).toBe(+new Date(2024, 4, 13));
    });

    it("should get the start and end of quarters (Day.js core doesn't support them)", () => {
      const instance = ante("2024-05-15 10:20");

      expect(+instance.startOf("q")).toBe(+new Date(2024, 3, 1));
      expect(+instance.endOf("quarter")).toBe(+new Date(2024, 5, 30, 23, 59, 59, 999));
      expect(+ante("2024-12-31").startOf("Q" as ante.Unit)).toBe(+new Date(2024, 9, 1));
      expect(+ante("2024-12-31").endOf("q")).toBe(+new Date(2024, 11, 31, 23, 59, 59, 999));
    });

    it("should handle DST days", () => {
      const spring = ante("2024-03-10 12:00");
      const fall = ante("2024-11-03 12:00");

      expect(spring.startOf("d").toISOString()).toBe("2024-03-10T05:00:00.000Z");
      expect(spring.endOf("d").toISOString()).toBe("2024-03-11T03:59:59.999Z");
      expect(fall.startOf("d").toISOString()).toBe("2024-11-03T04:00:00.000Z");
      expect(fall.endOf("d").toISOString()).toBe("2024-11-04T04:59:59.999Z");
      // NOTE: 23 and 25 hour days.
      expect(+spring.endOf("d") + 1 - +spring.startOf("d")).toBe(23 * 36e5);
      expect(+fall.endOf("d") + 1 - +fall.startOf("d")).toBe(25 * 36e5);
    });

    it("should keep the offset of the repeated hour (Day.js moves to the first one)", () => {
      // NOTE: The second 01:30 on 2024-11-03 (EST).
      const instance = ante("2024-11-03T06:30:20.500Z");

      expect(instance.hour()).toBe(1);
      expect(instance.startOf("h").toISOString()).toBe("2024-11-03T06:00:00.000Z");
      expect(instance.endOf("h").toISOString()).toBe("2024-11-03T06:59:59.999Z");
      expect(instance.startOf("m").toISOString()).toBe("2024-11-03T06:30:00.000Z");
      expect(instance.endOf("s").toISOString()).toBe("2024-11-03T06:30:20.999Z");
      expect(instance.startOf("d").toISOString()).toBe("2024-11-03T04:00:00.000Z");
    });

    it("should handle a non-system time zone", () => {
      // NOTE: Berlin skips 02:00-03:00 on 2024-03-31 and repeats it on 2024-10-27.
      for (const wall of ["2024-03-31T12:00", "2024-10-27T12:00", "2024-02-29T23:59"]) {
        const instance = zoned(wall, "Europe/Berlin");
        const temporal = Temporal.PlainDateTime.from(wall).toZonedDateTime("Europe/Berlin");
        const day = temporal.startOfDay();

        expect(instance.startOf("d").$zone).toBe("Europe/Berlin");
        expect(+instance.startOf("d")).toBe(day.epochMilliseconds);
        expect(+instance.endOf("d")).toBe(day.add({ days: 1 }).epochMilliseconds - 1);
        expect(+instance.startOf("M")).toBe(day.with({ day: 1 }).epochMilliseconds);
        expect(+instance.startOf("y")).toBe(day.with({ month: 1, day: 1 }).epochMilliseconds);
        expect(+instance.startOf("h")).toBe(
          temporal.round({ smallestUnit: "hour", roundingMode: "floor" }).epochMilliseconds
        );
        expect(+instance.endOf("y")).toBe(
          day.with({ month: 1, day: 1 }).add({ years: 1 }).epochMilliseconds - 1
        );
      }

      // NOTE: A time zone that skips midnight (Santiago, 2024-09-08 00:00 -> 01:00).
      const santiago = zoned("2024-09-08T12:00", "America/Santiago");

      expect(santiago.startOf("d").hour()).toBe(1);
      expect(+santiago.startOf("d")).toBe(
        Temporal.ZonedDateTime.from("2024-09-08T12:00[America/Santiago]").startOfDay()
          .epochMilliseconds
      );
      expect(zoned("2024-09-07T12:00", "America/Santiago").endOf("d").hour()).toBe(23);
    });

    it("should keep invalid instances invalid", () => {
      for (const unit of ["y", "q", "M", "w", "d", "h", "m", "s", "ms", "isoWeek"] as const) {
        expect(ante(null).startOf(unit).isValid()).toBe(false);
        expect(ante(null).endOf(unit).isValid()).toBe(false);
        expect(valueOfStartOf(ante(null), unit)).toBeNaN();
      }
    });

    it("should return the epoch for a missing unit", () => {
      const instance = ante("2024-05-15 10:20:30.040");

      expect(valueOfStartOf(instance)).toBe(+instance);
      expect(valueOfStartOf(instance, undefined, 0, true)).toBe(+instance);
    });

    it("should not mutate the instance", () => {
      const instance = ante("2024-05-15 10:20");
      const start = instance.startOf("M");
      const end = instance.endOf("M");

      expect(start).not.toBe(instance);
      expect(end).not.toBe(instance);
      expect(+instance).toBe(+ante("2024-05-15 10:20"));
      expect(instance.date()).toBe(15);
    });

    it("should keep years 0-99 as is", () => {
      const instance = ante("0050-05-15").startOf("y");

      expect(instance.year()).toBe(50);
      expect(ante("0050-05-15").endOf("y").year()).toBe(50);
    });
  });

  describe("Intentional deviations", () => {
    it("should read lowercase q as a quarter", () => {
      // NOTE: Day.js core adds 1 ms for "q" (and "Q"), Moment ignores lowercase "q".
      expect(+dayjs("2024-05-15").add(1, loose("q"))).toBe(+dayjs("2024-05-15") + 1);
      expect(ante("2024-05-15 10:20").add(1, "q").toISOString()).toBe("2024-08-15T14:20:00.000Z");
      expect(ante("2024-11-30").add(-2, "q").toISOString()).toBe("2024-05-30T04:00:00.000Z");
      expect(ante("2024-05-15 10:20").startOf("q").toISOString()).toBe("2024-04-01T04:00:00.000Z");
      expect(ante("2024-02-15").endOf("q").toISOString()).toBe("2024-04-01T03:59:59.999Z");
    });

    it("should truncate fractional months, quarters and years", () => {
      // NOTE: The same as Day.js for months and years (`Date`'s setters truncate), Moment rounds.
      expect(ante("2024-05-15").add(1.9, "M").month()).toBe(5);
      // NOTE: May (4) - 1.9 is 2.1, truncated to March (2).
      expect(ante("2024-05-15").add(-1.9, "M").month()).toBe(2);
      expect(+ante("2024-05-15").add(-1.9, "M")).toBe(+dayjs("2024-05-15").add(-1.9, "M"));
      expect(ante("2024-05-15").add(1.5, "q").month()).toBe(8);
      expect(ante("2024-05-15").add(0.9, "y").year()).toBe(2024);
      expect(+ante("2024-05-15").add(1.9, "M")).toBe(+dayjs("2024-05-15").add(1.9, "M"));
    });

    it("should round fractional days and weeks to whole days", () => {
      expect(ante("2024-05-15").add(1.5, "d").date()).toBe(17);
      expect(ante("2024-05-15").add(-1.5, "d").date()).toBe(14);
      expect(ante("2024-05-15").add(0.5, "w").date()).toBe(19);
      expect(ante("2024-05-15").add(2.5, "D").date()).toBe(18);
    });

    it("should keep years 0-99 as written", () => {
      // NOTE: Day.js reads "0050" as 1950 and its setters move years 0-99 to 1900-1999.
      expect(dayjs("0050-01-31").year()).toBe(1950);
      expect(ymd(ante("0050-01-31").add(1, "M"))).toBe("0050-02-28");
      expect(ymd(ante("0048-01-31").add(1, "M"))).toBe("0048-02-29");
      expect(ymd(ante("0099-12-31").add(1, "d"))).toBe("0100-01-01");
      expect(ante("0100-01-01").subtract(1, "y").year()).toBe(99);
      expect(ante("0000-06-15").add(-1, "y").year()).toBe(-1);
      expect(ymd(ante("0050-05-15").startOf("q"))).toBe("0050-04-01");
      expect(ymd(ante("0050-05-15").endOf("M"))).toBe("0050-05-31");
      expect(ante("0050-05-15").endOf("M").hour()).toBe(23);
      // NOTE: 0050-05-18 is a Wednesday (proleptic Gregorian).
      expect(ymd(ante("0050-05-18").startOf("w"))).toBe("0050-05-15");
      expect(ymd(ante("0050-05-18").endOf("isoWeek"))).toBe("0050-05-22");
    });

    it("should add months into a DST gap on the 1st the same as Moment (Day.js moves forward)", () => {
      // NOTE: DST started on 1990-04-01 in New York, Day.js's month setter goes through the 1st of
      // the target month (`date(1)`), which moves 02:30 to 03:30 and keeps it on the 30th.
      const value = "1990-03-30 02:30";

      expect(dayjs(value).add(1, "M").hour()).toBe(3);
      expect(ante(value).add(1, "M").hour()).toBe(2);
      expect(+ante(value).add(1, "M")).toBe(+moment(value).add(1, "M"));
      expect(+ante("1987-04-30 02:59:40").add(12, "q")).toBe(
        +moment("1987-04-30 02:59:40").add(12, "Q")
      );
    });
  });

  describe("Branches", () => {
    it("should ignore the week start for ISO weeks", () => {
      const instance = ante("2024-05-19 10:20");

      expect(+instance.locale(weekStarting(3)).startOf("isoWeek")).toBe(+new Date(2024, 4, 13));
      expect(+instance.locale(weekStarting(0)).endOf("isoWeek")).toBe(
        +new Date(2024, 4, 19, 23, 59, 59, 999)
      );
      expect(+instance.endOf("IsoWeeks" as "isoWeek")).toBe(
        +moment(instance.$epoch).endOf("isoWeek")
      );
    });

    it("should return the instance for milliseconds and unknown units", () => {
      const instance = ante("2024-05-15 10:20:30.040");

      for (const unit of ["ms", "millisecond", "foo"]) {
        expect(+instance.startOf(unit as ante.Unit)).toBe(+instance);
        expect(+instance.endOf(unit as ante.Unit)).toBe(+instance);
      }
    });

    it("should keep the time zone of the end of a unit", () => {
      const instance = zoned("2024-05-15T10:20", "Asia/Tokyo");

      for (const unit of ["y", "q", "M", "w", "d", "h", "isoWeek"] as const) {
        expect(instance.endOf(unit).$zone).toBe("Asia/Tokyo");
        expect(instance.startOf(unit).$zone).toBe("Asia/Tokyo");
      }
      expect(instance.endOf("q").toISOString()).toBe("2024-06-30T14:59:59.999Z");
      expect(instance.endOf("isoWeek").toISOString()).toBe("2024-05-19T14:59:59.999Z");
    });

    it("should be invalid out of range", () => {
      const max = ante(8.64e15);

      expect(max.add(1, "ms").isValid()).toBe(dayjs(8.64e15).add(1, "ms").isValid());
      expect(max.add(1, "d").isValid()).toBe(dayjs(8.64e15).add(1, "d").isValid());
      expect(max.add(1, "M").isValid()).toBe(dayjs(8.64e15).add(1, "M").isValid());
      expect(ante(-8.64e15).add(-1, "y").isValid()).toBe(dayjs(-8.64e15).add(-1, "y").isValid());
    });
  });

  describe("Properties", () => {
    const epochs = samples(1234, 400);
    const amounts = [1, -1, 2, -3, 5, 12, -13, 40];
    const absolute = ["ms", "s", "m", "h"] as const;
    const calendar = ["d", "w", "M", "y"] as const;

    it.each([...absolute, ...calendar, "q"] as const)(
      "should add and subtract %s the same as Day.js and round trip",
      (unit) => {
        epochs.forEach((epoch, index) => {
          const amount = amounts[index % amounts.length] as number;
          const instance = ante(epoch);
          const back = instance.add(amount, unit).subtract(amount, unit);
          // NOTE: Day.js core adds "q" as milliseconds, and its months move times out of a DST gap
          // on the 1st of the target month (see above), Moment adds them the same as antejs.
          const expected =
            unit === "M" || unit === "q" || unit === "y"
              ? moment(epoch)
                  .add(amount, unit === "q" ? "Q" : unit)
                  .subtract(amount, unit === "q" ? "Q" : unit)
              : dayjs(epoch).add(amount, unit).subtract(amount, unit);

          // NOTE: Absolute units always round trip, calendar units unless the date is clamped
          // (Jan 31 + 1 month is Feb 29) or the time is in a DST gap or repeated hour.
          const roundTrips =
            absolute.includes(unit as (typeof absolute)[number]) ||
            (instance.date() <= 28 && instance.hour() !== 1 && instance.hour() !== 2);

          expect(+back).toBe(+expected);
          expect(+back).toBe(roundTrips ? epoch : +expected);
        });
      }
    );

    it.each(["y", "q", "M", "w", "isoWeek", "d", "h", "m", "s"] as const)(
      "should contain the instance between the start and end of %s",
      (unit) => {
        for (const epoch of epochs) {
          const instance = ante(epoch);
          const start = instance.startOf(unit);
          const end = instance.endOf(unit);

          // NOTE: Day.js core has no quarters (nor ISO weeks), and moves the second repeated hour
          // of a fall back to the first one, Moment keeps it the same as antejs.
          const [referenceStart, referenceEnd] =
            unit === "q" || unit === "isoWeek" || unit === "h" || unit === "m" || unit === "s"
              ? [
                  moment(epoch).startOf(unit === "q" ? "Q" : unit),
                  moment(epoch).endOf(unit === "q" ? "Q" : unit),
                ]
              : [dayjs(epoch).startOf(unit), dayjs(epoch).endOf(unit)];

          expect(+start).toBeLessThanOrEqual(epoch);
          expect(+end).toBeGreaterThanOrEqual(epoch);
          expect(+start).toBe(+referenceStart);
          expect(+end).toBe(+referenceEnd);
        }
      }
    );

    it.each(["y", "q", "M", "w", "d", "h", "m", "s"] as const)(
      "should end %s 1 ms before the start of the next one",
      (unit) => {
        for (const epoch of epochs) {
          const instance = ante(epoch);
          const next = instance.startOf(unit).add(1, unit);

          // NOTE: Moment for the units Day.js core lacks or moves (quarters, the repeated hour).
          const reference =
            unit === "q" || unit === "h" || unit === "m" || unit === "s"
              ? moment(epoch)
                  .startOf(unit === "q" ? "Q" : unit)
                  .add(1, unit === "q" ? "Q" : unit)
              : dayjs(epoch).startOf(unit).add(1, unit);

          expect(+instance.endOf(unit) + 1).toBe(+next);
          expect(+next.startOf(unit)).toBe(+next);
          expect(+next).toBe(+reference);
        }
      }
    );
  });
});

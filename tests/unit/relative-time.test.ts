// cspell:ignore heures heure Stunden dans mois
import { relativeTime, relativeWords } from "@/extension/relative-time/index.js";
import { yuga } from "@/index.js";
import dayjs from "dayjs";
import dayjsRelativeTime from "dayjs/plugin/relativeTime.js";
import { afterEach, describe, expect, it, vi } from "vitest";

yuga.extend(relativeTime);
dayjs.extend(dayjsRelativeTime);

const base = "2024-05-15T10:20:30";
type Unit = "second" | "minute" | "hour" | "day" | "month" | "year";

// NOTE: Every threshold boundary of Day.js (44s, 89s, 44m, 89m, 21h, 35h, 25d, 45d, 10M, 17M), its
// neighbors and some values in between.
const offsets: [number, Unit][] = [
  ...[0, 1, 30, 43, 44, 45, 46, 60, 88, 89, 90, 100, 120].map((n): [number, Unit] => [n, "second"]),
  ...[1, 2, 43, 44, 45, 46, 60, 89, 90, 120].map((n): [number, Unit] => [n, "minute"]),
  ...[1, 2, 20, 21, 22, 34, 35, 36, 48].map((n): [number, Unit] => [n, "hour"]),
  ...[1, 2, 24, 25, 26, 30, 44, 45, 46, 60, 300].map((n): [number, Unit] => [n, "day"]),
  ...[1, 2, 9, 10, 11, 16, 17, 18, 24].map((n): [number, Unit] => [n, "month"]),
  ...[1, 2, 5].map((n): [number, Unit] => [n, "year"]),
];

describe("relativeTime (en, against Day.js)", () => {
  for (const sign of [-1, 1]) {
    for (const withoutSuffix of [false, true]) {
      it(`Should match Day.js, ${sign < 0 ? "past" : "future"}, withoutSuffix ${withoutSuffix}`, () => {
        for (const [n, unit] of offsets) {
          const other = dayjs(base).add(sign * n, unit);
          const that = yuga(base).add(sign * n, unit);

          expect(yuga(base).from(that, withoutSuffix), `${sign * n} ${unit} from`).toBe(
            dayjs(base).from(other, withoutSuffix)
          );
          expect(yuga(base).to(that, withoutSuffix), `${sign * n} ${unit} to`).toBe(
            dayjs(base).to(other, withoutSuffix)
          );
        }
      });
    }
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it("Should be relative to now", () => {
    // NOTE: Fake timers, 90 seconds is on a rounding boundary and both libraries read the clock.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-05-15T10:20:30.250"));

    for (const ms of [0, 1e3, 3e4, 9e4, 36e5, 2e8, 4e9, 4e10, 9e10]) {
      for (const sign of [-1, 1]) {
        const at = Date.now() + sign * ms;

        expect(yuga(at).fromNow()).toBe(dayjs(at).fromNow());
        expect(yuga(at).toNow(true)).toBe(dayjs(at).toNow(true));
      }
    }
  });

  it("Should read the examples", () => {
    expect(yuga("2024-01-01").from("2024-01-03")).toBe("2 days ago");
    expect(yuga("2024-01-01").to("2024-01-03")).toBe("in 2 days");
    expect(yuga("2024-01-01").to("2024-01-03", true)).toBe("2 days");
    expect(yuga(Date.now() - 60 * 60 * 2e3).fromNow()).toBe("2 hours ago");
  });

  it("Should be the locale's invalid text for invalid dates", () => {
    expect(yuga("nope").fromNow()).toBe("Invalid Date");
    expect(yuga().from(yuga("nope"))).toBe("Invalid Date");
  });

  it("Should keep instances immutable", () => {
    const instance = yuga(base);

    instance.from("2030-01-01");
    expect(+instance).toBe(+yuga(base));
  });
});

describe("relativeTime thresholds and rounding", () => {
  const sizes: Record<string, number> = {
    second: 1,
    minute: 60,
    hour: 3600,
    day: 86400,
    month: 2592000,
    year: 31536000,
  };
  const measure = (seconds: number) => (unit: string) => seconds / sizes[unit]!;

  it("Should use custom thresholds", () => {
    const thresholds = [
      { l: "s", r: 9, d: "second" as const },
      { l: "m", r: 59 },
      { l: "mm", r: 59, d: "minute" as const },
      { l: "h", r: 23 },
      { l: "hh", d: "hour" as const },
    ];

    expect(relativeWords(measure(-5), "en", false, { thresholds })).toBe("a few seconds ago");
    expect(relativeWords(measure(-30), "en", false, { thresholds })).toBe("a minute ago");
    expect(relativeWords(measure(-1800), "en", false, { thresholds })).toBe("30 minutes ago");
    expect(relativeWords(measure(-86400 * 3), "en", false, { thresholds })).toBe("72 hours ago");
  });

  it("Should use custom rounding", () => {
    expect(relativeWords(measure(7500), "en", true, { rounding: Math.floor })).toBe("2 hours");
    expect(relativeWords(measure(7500), "en", true, { rounding: Math.ceil })).toBe("3 hours");
    expect(relativeWords(measure(7500), "en", true, {})).toBe("2 hours");
  });
});

const at = (locale: string) => yuga(base).locale(locale);

describe("relativeTime other locales", () => {
  it("Should use Intl.RelativeTimeFormat", () => {
    for (const locale of ["fr", "de", "he", "ru", "ja", "en-gb"]) {
      const format = new Intl.RelativeTimeFormat(locale, { numeric: "always" });

      expect(at(locale).from(yuga(base).add(2, "hour"))).toBe(format.format(-2, "hour"));
      expect(at(locale).to(yuga(base).add(3, "day"))).toBe(format.format(3, "day"));
      expect(at(locale).from(yuga(base).add(60, "second"))).toBe(format.format(-1, "minute"));
      expect(at(locale).from(yuga(base).add(10, "second"))).toBe(format.format(-10, "second"));
      expect(at(locale).from(yuga(base).add(3, "month"))).toBe(format.format(-3, "month"));
      expect(at(locale).from(yuga(base).add(2, "year"))).toBe(format.format(-2, "year"));
    }

    expect(at("fr").from(yuga(base).add(2, "hour"))).toBe("il y a 2 heures");
    expect(at("de").from(yuga(base).add(2, "hour"))).toBe("vor 2 Stunden");
  });

  it("Should use Intl.NumberFormat without the suffix", () => {
    for (const locale of ["fr", "de", "ru"]) {
      const number = (unit: string) =>
        new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" });

      expect(at(locale).from(yuga(base).add(2, "hour"), true)).toBe(number("hour").format(2));
      expect(at(locale).to(yuga(base).add(5, "day"), true)).toBe(number("day").format(5));
      expect(at(locale).from(yuga(base).add(60, "second"), true)).toBe(number("minute").format(1));
    }

    expect(at("fr").from(yuga(base).add(2, "hour"), true)).toBe("2\u00A0heures");
  });

  it("Should use a custom relativeTime object", () => {
    yuga.locale({
      name: "test-rel",
      months: yuga.en.months,
      weekdays: yuga.en.weekdays,
      ordinal: String,
      relativeTime: {
        future: "dans %s",
        past: (words) => `il y a ${words}`,
        s: "un instant",
        m: "une minute",
        mm: (count, _, key) => `${count}${key}`,
        h: "une heure",
        hh: "%d h",
        d: "un jour",
        dd: "%d j",
        M: "un mois",
        MM: "%d mois",
        y: "un an",
        yy: "%d ans",
      },
    });

    expect(at("test-rel").from(yuga(base).add(10, "second"))).toBe("il y a un instant");
    expect(at("test-rel").to(yuga(base).add(10, "minute"))).toBe("dans 10mm");
    expect(at("test-rel").to(yuga(base).add(3, "day"), true)).toBe("3 j");
    expect(at("test-rel").from(yuga(base).add(3, "hour"))).toBe("il y a 3 h");
  });

  it("Should fall back to English for locales Intl can't build", () => {
    yuga.locale({
      name: "x_y",
      months: yuga.en.months,
      weekdays: yuga.en.weekdays,
      ordinal: String,
    });

    expect(at("x_y").from(yuga(base).add(2, "hour"))).toBe("2 hours ago");
  });
});

import { weeks } from "@/extension/weeks/index.js";
import { yuga } from "@/index.js";
import { weekYear as weekYearOf } from "@/extension/weeks/index.js";
import dayjs from "dayjs";
import ar from "dayjs/locale/ar.js";
import de from "dayjs/locale/de.js";
import enGb from "dayjs/locale/en-gb.js";
import fr from "dayjs/locale/fr.js";
import he from "dayjs/locale/he.js";
import isLeapYear from "dayjs/plugin/isLeapYear.js";
import isoWeek from "dayjs/plugin/isoWeek.js";
import isoWeeksInYear from "dayjs/plugin/isoWeeksInYear.js";
import weekOfYear from "dayjs/plugin/weekOfYear.js";
import weekYear from "dayjs/plugin/weekYear.js";
import weekday from "dayjs/plugin/weekday.js";
import { describe, expect, it } from "vitest";

dayjs.extend(isLeapYear);
dayjs.extend(isoWeek);
dayjs.extend(isoWeeksInYear);
dayjs.extend(weekOfYear);
dayjs.extend(weekYear);
dayjs.extend(weekday);
yuga.extend(weeks);

/**
 * Compares the week extension against Day.js's `weekday`, `isoWeek`, `weekYear` and
 * `isoWeeksInYear` plugins, over every day around New Year. The locales cover every `weekStart`
 * (Sunday `en` and `he`, Monday `en-gb`, `de` and `fr`, Saturday `ar`) and both `yearStart`s. `TZ`
 * is pinned to "America/New_York" (see `vitest.config.ts`).
 */

// NOTE: Importing a Day.js locale registers it by its name.
void [ar, de, enGb, fr, he];

const locales = ["en", "en-gb", "de", "fr", "ar", "he"];
// NOTE: Years starting and ending on every day of the week (2026 has 53 ISO weeks, 2020 and 2015
// too), leap years among them, a century year and 2000.
const years = [1999, 2000, 2004, 2015, 2020, 2021, 2024, 2025, 2026, 2027, 2032, 2100];

const days: string[] = [];

for (const year of years) {
  for (let date = 1; date <= 31; date += 1) {
    const pad = String(date).padStart(2, "0");

    days.push(`${year - 1}-12-${pad}`, `${year}-01-${pad}`);
  }
}

describe("weeks extension", () => {
  it("should match Day.js's getters every day around New Year in every locale", () => {
    for (const name of locales) {
      for (const day of days) {
        // NOTE: Not 23:59:59.999, Day.js's `week()` is 0 in the last millisecond of the day before
        // the first week (`1999-01-03` in `en-gb`) and its `weekYear` reads the previous year as
        // the new one.
        for (const time of ["00:00", "12:00", "23:59:59"]) {
          const actual = yuga(`${day} ${time}`).locale(name);
          const expected = dayjs(`${day} ${time}`).locale(name);

          // NOTE: One comparison per instance, the failure shows which instance and getter.
          expect({
            name,
            day,
            time,
            values: [
              actual.weekday(),
              actual.isoWeekday(),
              actual.isoWeek(),
              actual.isoWeekYear(),
              actual.weekYear(),
              actual.isoWeeksInYear(),
            ],
          }).toEqual({
            name,
            day,
            time,
            values: [
              expected.weekday(),
              expected.isoWeekday(),
              expected.isoWeek(),
              expected.isoWeekYear(),
              expected.weekYear(),
              expected.isoWeeksInYear(),
            ],
          });
        }
      }
    }
  });

  it("should match Day.js's setters", () => {
    for (const name of locales) {
      for (const day of days.filter((_, index) => index % 3 === 0)) {
        const actual = yuga(`${day} 10:20`).locale(name);
        const expected = dayjs(`${day} 10:20`).locale(name);

        for (const value of [-8, -1, 0, 1, 3, 6, 7, 9]) {
          expect([
            +actual.weekday(value),
            +actual.isoWeekday(value),
            +actual.isoWeek(value),
          ]).toEqual([
            +expected.weekday(value),
            +expected.isoWeekday(value),
            +expected.isoWeek(value),
          ]);
        }
      }
    }
  });

  it("should keep the time and the locale, and not change the instance", () => {
    const instance = yuga("2024-12-30 10:20:30.040").locale("en-gb");
    const moved = instance.weekday(6);

    expect(moved.format("YYYY-MM-DD HH:mm:ss.SSS")).toBe("2025-01-05 10:20:30.040");
    expect(moved.locale()).toBe("en-gb");
    expect(instance.format("YYYY-MM-DD")).toBe("2024-12-30");
  });

  it("should move by calendar days across DST", () => {
    // NOTE: DST in New York starts on 2024-03-10.
    expect(yuga("2024-03-09 12:00").isoWeekday(7).format("YYYY-MM-DD HH:mm")).toBe(
      "2024-03-10 12:00"
    );
    expect(+yuga("2024-03-09 12:00").isoWeekday(7)).toBe(+dayjs("2024-03-09 12:00").isoWeekday(7));
  });

  it("should know the New Year edge cases", () => {
    expect(yuga("2024-12-30").isoWeekYear()).toBe(2025);
    expect(yuga("2024-12-30").isoWeek()).toBe(1);
    expect(yuga("2021-01-03").isoWeekYear()).toBe(2020);
    expect(yuga("2026-12-31").isoWeeksInYear()).toBe(53);
    expect(yuga("2025-06-01").isoWeeksInYear()).toBe(52);
  });

  it("should be invalid for an invalid instance", () => {
    const invalid = yuga("nope");

    expect(invalid.weekday()).toBeNaN();
    expect(invalid.isoWeekday()).toBeNaN();
    expect(invalid.isoWeekYear()).toBeNaN();
    expect(invalid.weekYear()).toBeNaN();
    expect(invalid.weekday(1).isValid()).toBe(false);
    expect(invalid.isoWeek(1).isValid()).toBe(false);
  });

  it("should compute the week year from explicit week fields", () => {
    // NOTE: December 29th 2024 is a Sunday: the last week of 2024 for Monday weeks, and the first
    // week of 2025 for Sunday weeks that need 1 day (they contain January 1st).
    expect(weekYearOf(yuga("2024-12-29"), 1, 4)).toBe(2024);
    expect(weekYearOf(yuga("2024-12-29"), 0, 1)).toBe(2025);
  });
});

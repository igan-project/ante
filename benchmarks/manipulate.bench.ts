import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date, dstDay, monthEnd, zone } = fixtures;

describe("Manipulate", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);
  const anteUTC = anteDate.utc();
  const dayjsUTC = dayjsDate.utc();
  const luxonUTC = luxonDate.toUTC();
  const momentUTC = momentDate.clone().utc();
  const anteZoned = ante.tz(date, zone);
  const dayjsZoned = dayjsDate.tz(zone);
  const luxonZoned = luxonDate.setZone(zone);
  const anteFrench = anteDate.locale("fr");
  const dayjsFrench = dayjsDate.locale("fr");
  const luxonFrench = luxonDate.setLocale("fr");
  const momentFrench = momentDate.clone().locale("fr");

  // NOTE: Milliseconds and hours are absolute time, days, months and years move the wall clock.
  for (const [unit, luxonUnit] of [
    ["ms", "milliseconds"],
    ["h", "hours"],
    ["d", "days"],
    ["M", "months"],
    ["y", "years"],
  ] as const) {
    test(
      `add ${unit}`,
      compare({
        antejs: () => anteDate.add(1, unit),
        dayjs: () => dayjsDate.add(1, unit),
        luxon: () => luxonDate.plus({ [luxonUnit]: 1 }),
        moment: () => momentDate.clone().add(1, unit),
      })
    );
  }

  test(
    "add a month at the end of the month",
    (() => {
      const anteEnd = ante(monthEnd);
      const dayjsEnd = dayjs(monthEnd);
      const luxonEnd = DateTime.fromJSDate(monthEnd);
      const momentEnd = moment(monthEnd);

      return compare({
        antejs: () => anteEnd.add(1, "M"),
        dayjs: () => dayjsEnd.add(1, "M"),
        luxon: () => luxonEnd.plus({ months: 1 }),
        moment: () => momentEnd.clone().add(1, "M"),
      });
    })()
  );

  test(
    "add a day across DST",
    (() => {
      const anteDST = ante(dstDay);
      const dayjsDST = dayjs(dstDay);
      const luxonDST = DateTime.fromJSDate(dstDay);
      const momentDST = moment(dstDay);

      return compare({
        antejs: () => anteDST.add(1, "d"),
        dayjs: () => dayjsDST.add(1, "d"),
        luxon: () => luxonDST.plus({ days: 1 }),
        moment: () => momentDST.clone().add(1, "d"),
      });
    })()
  );

  test(
    "add a day in UTC",
    compare({
      antejs: () => anteUTC.add(1, "d"),
      dayjs: () => dayjsUTC.add(1, "d"),
      luxon: () => luxonUTC.plus({ days: 1 }),
      moment: () => momentUTC.clone().add(1, "d"),
    })
  );

  test(
    "add a day in a time zone",
    compare({
      antejs: () => anteZoned.add(1, "d"),
      dayjs: () => dayjsZoned.add(1, "d"),
      luxon: () => luxonZoned.plus({ days: 1 }),
    })
  );

  test(
    "add a quarter",
    compare({
      antejs: () => anteDate.add(1, "Q"),
      dayjs: () => dayjsDate.add(1, "Q"),
      luxon: () => luxonDate.plus({ quarters: 1 }),
      moment: () => momentDate.clone().add(1, "Q"),
    })
  );

  test(
    "subtract a month",
    compare({
      antejs: () => anteDate.subtract(1, "M"),
      dayjs: () => dayjsDate.subtract(1, "M"),
      luxon: () => luxonDate.minus({ months: 1 }),
      moment: () => momentDate.clone().subtract(1, "M"),
    })
  );

  test(
    "add to invalid",
    (() => {
      const anteInvalid = ante(null);
      const dayjsInvalid = dayjs(null);
      const momentInvalid = moment.invalid();

      return compare({
        antejs: () => anteInvalid.add(1, "M"),
        dayjs: () => dayjsInvalid.add(1, "M"),
        moment: () => momentInvalid.clone().add(1, "M"),
      });
    })()
  );

  for (const unit of ["hour", "day", "week", "month", "year"] as const) {
    test(
      `startOf ${unit}`,
      compare({
        antejs: () => anteDate.startOf(unit),
        dayjs: () => dayjsDate.startOf(unit),
        luxon: () => luxonDate.startOf(unit),
        moment: () => momentDate.clone().startOf(unit),
      })
    );
  }

  test(
    "startOf isoWeek",
    compare({
      antejs: () => anteDate.startOf("isoWeek"),
      dayjs: () => dayjsDate.startOf("isoWeek"),
      luxon: () => luxonDate.startOf("week"),
      moment: () => momentDate.clone().startOf("isoWeek"),
    })
  );

  test(
    "startOf week in a locale (fr)",
    compare({
      antejs: () => anteFrench.startOf("week"),
      dayjs: () => dayjsFrench.startOf("week"),
      luxon: () => luxonFrench.startOf("week", { useLocaleWeeks: true }),
      moment: () => momentFrench.clone().startOf("week"),
    })
  );

  test(
    "startOf day in UTC",
    compare({
      antejs: () => anteUTC.startOf("day"),
      dayjs: () => dayjsUTC.startOf("day"),
      luxon: () => luxonUTC.startOf("day"),
      moment: () => momentUTC.clone().startOf("day"),
    })
  );

  test(
    "startOf day in a time zone",
    compare({
      antejs: () => anteZoned.startOf("day"),
      dayjs: () => dayjsZoned.startOf("day"),
      luxon: () => luxonZoned.startOf("day"),
    })
  );

  test(
    "endOf month",
    compare({
      antejs: () => anteDate.endOf("month"),
      dayjs: () => dayjsDate.endOf("month"),
      luxon: () => luxonDate.endOf("month"),
      moment: () => momentDate.clone().endOf("month"),
    })
  );

  test(
    "endOf hour",
    compare({
      antejs: () => anteDate.endOf("hour"),
      dayjs: () => dayjsDate.endOf("hour"),
      luxon: () => luxonDate.endOf("hour"),
      moment: () => momentDate.clone().endOf("hour"),
    })
  );
});

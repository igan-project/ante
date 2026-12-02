import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { yuga, DateTime, dayjs, moment } = libraries;
const { date, later, zone } = fixtures;

describe("Comparison", () => {
  const yugaDate = yuga(date);
  const yugaLater = yuga(later);
  const dayjsDate = dayjs(date);
  const dayjsLater = dayjs(later);
  const luxonDate = DateTime.fromJSDate(date);
  const luxonLater = DateTime.fromJSDate(later);
  const momentDate = moment(date);
  const momentLater = moment(later);

  test("isBefore", async ({ bench }) => {
    await bench.compare(
      bench("yugajs", () => yugaDate.isBefore(yugaLater)),
      bench("dayjs", () => dayjsDate.isBefore(dayjsLater)),
      bench("luxon", () => luxonDate < luxonLater),
      bench("moment", () => momentDate.isBefore(momentLater))
    );
  });

  test("isSame by unit", async ({ bench }) => {
    await bench.compare(
      bench("yugajs", () => yugaDate.isSame(yugaLater, "month")),
      bench("dayjs", () => dayjsDate.isSame(dayjsLater, "month")),
      bench("luxon", () => luxonDate.hasSame(luxonLater, "month")),
      bench("moment", () => momentDate.isSame(momentLater, "month"))
    );
  });

  const yugaZoned = yuga.tz(date, zone);
  const dayjsZoned = dayjs(date).tz(zone);
  const luxonZoned = luxonDate.setZone(zone);
  const yugaFrench = yugaDate.locale("fr");
  const dayjsFrench = dayjsDate.locale("fr");
  const luxonFrench = luxonDate.setLocale("fr");
  const momentFrench = momentDate.clone().locale("fr");

  test(
    "isAfter",
    compare({
      yugajs: () => yugaDate.isAfter(yugaLater),
      dayjs: () => dayjsDate.isAfter(dayjsLater),
      luxon: () => luxonDate > luxonLater,
      moment: () => momentDate.isAfter(momentLater),
    })
  );

  test(
    "isSame",
    compare({
      yugajs: () => yugaDate.isSame(yugaLater),
      dayjs: () => dayjsDate.isSame(dayjsLater),
      luxon: () => +luxonDate === +luxonLater,
      moment: () => momentDate.isSame(momentLater),
    })
  );

  for (const unit of ["hour", "day", "week", "year"] as const) {
    test(
      `isSame by ${unit}`,
      compare({
        yugajs: () => yugaDate.isSame(yugaLater, unit),
        dayjs: () => dayjsDate.isSame(dayjsLater, unit),
        luxon: () => luxonDate.hasSame(luxonLater, unit),
        moment: () => momentDate.isSame(momentLater, unit),
      })
    );
  }

  test(
    "isSame by week in a locale (fr)",
    compare({
      yugajs: () => yugaFrench.isSame(yugaLater, "week"),
      dayjs: () => dayjsFrench.isSame(dayjsLater, "week"),
      luxon: () => luxonFrench.hasSame(luxonLater, "week"),
      moment: () => momentFrench.isSame(momentLater, "week"),
    })
  );

  test(
    "isSame by ISO week",
    compare({
      yugajs: () => yugaDate.isSame(yugaLater, "isoWeek"),
      dayjs: () => dayjsDate.isSame(dayjsLater, "isoWeek"),
      moment: () => momentDate.isSame(momentLater, "isoWeek"),
    })
  );

  test(
    "isSame by day in a time zone",
    compare({
      yugajs: () => yugaZoned.isSame(yugaLater, "day"),
      dayjs: () => dayjsZoned.isSame(dayjsLater, "day"),
      luxon: () => luxonZoned.hasSame(luxonLater, "day"),
    })
  );

  test(
    "isBefore by month",
    compare({
      yugajs: () => yugaDate.isBefore(yugaLater, "month"),
      dayjs: () => dayjsDate.isBefore(dayjsLater, "month"),
      luxon: () => luxonDate.startOf("month") < luxonLater.startOf("month"),
      moment: () => momentDate.isBefore(momentLater, "month"),
    })
  );

  test(
    "isSameOrBefore by day",
    compare({
      yugajs: () => yugaDate.isSameOrBefore(yugaLater, "day"),
      dayjs: () => dayjsDate.isSameOrBefore(dayjsLater, "day"),
      luxon: () => luxonDate.startOf("day") <= luxonLater,
      moment: () => momentDate.isSameOrBefore(momentLater, "day"),
    })
  );

  test(
    "isSameOrAfter by day",
    compare({
      yugajs: () => yugaDate.isSameOrAfter(yugaLater, "day"),
      dayjs: () => dayjsDate.isSameOrAfter(dayjsLater, "day"),
      luxon: () => luxonDate.endOf("day") >= luxonLater,
      moment: () => momentDate.isSameOrAfter(momentLater, "day"),
    })
  );

  test(
    "isBefore a Date",
    compare({
      yugajs: () => yugaDate.isBefore(later),
      dayjs: () => dayjsDate.isBefore(later),
      luxon: () => luxonDate < DateTime.fromJSDate(later),
      moment: () => momentDate.isBefore(later),
    })
  );

  test(
    "isBefore a string",
    compare({
      yugajs: () => yugaDate.isBefore("2024-05-16 10:20"),
      dayjs: () => dayjsDate.isBefore("2024-05-16 10:20"),
      luxon: () => luxonDate < DateTime.fromSQL("2024-05-16 10:20"),
      moment: () => momentDate.isBefore("2024-05-16 10:20"),
    })
  );

  test(
    "isBefore invalid",
    compare({
      yugajs: () => yugaDate.isBefore(null),
      dayjs: () => dayjsDate.isBefore(null),
      moment: () => momentDate.isBefore(null),
    })
  );
});

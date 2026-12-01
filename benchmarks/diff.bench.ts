import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date, monthEnd, zone } = fixtures;

describe("Diff", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);
  const anteEnd = ante(monthEnd);
  const dayjsEnd = dayjs(monthEnd);
  const luxonEnd = DateTime.fromJSDate(monthEnd);
  const momentEnd = moment(monthEnd);

  test(
    "milliseconds",
    compare({
      antejs: () => anteDate.diff(anteEnd),
      dayjs: () => dayjsDate.diff(dayjsEnd),
      luxon: () => luxonDate.diff(luxonEnd).milliseconds,
      moment: () => momentDate.diff(momentEnd),
    })
  );

  for (const [unit, luxonUnit] of [
    ["h", "hours"],
    ["d", "days"],
    ["w", "weeks"],
    ["M", "months"],
    ["y", "years"],
  ] as const) {
    test(
      `in ${unit}`,
      compare({
        antejs: () => anteDate.diff(anteEnd, unit),
        dayjs: () => dayjsDate.diff(dayjsEnd, unit),
        luxon: () => Math.trunc(luxonDate.diff(luxonEnd, luxonUnit).get(luxonUnit)),
        moment: () => momentDate.diff(momentEnd, unit),
      })
    );
  }

  test(
    "months with the fraction",
    compare({
      antejs: () => anteDate.diff(anteEnd, "M", true),
      dayjs: () => dayjsDate.diff(dayjsEnd, "M", true),
      luxon: () => luxonDate.diff(luxonEnd, "months").months,
      moment: () => momentDate.diff(momentEnd, "M", true),
    })
  );

  test(
    "exact months (Temporal)",
    compare({
      antejs: () => anteDate.diff(anteEnd, "M", { exact: true, float: true }),
      luxon: () => luxonDate.diff(luxonEnd, "months").months,
    })
  );

  test(
    "days from a string",
    compare({
      antejs: () => anteDate.diff("2024-01-31 10:20", "d"),
      dayjs: () => dayjsDate.diff("2024-01-31 10:20", "d"),
      luxon: () => luxonDate.diff(DateTime.fromSQL("2024-01-31 10:20"), "days").days,
      moment: () => momentDate.diff("2024-01-31 10:20", "d"),
    })
  );

  test(
    "days in a time zone",
    (() => {
      const anteZoned = ante.tz(date, zone);
      const anteZonedEnd = ante.tz(monthEnd, zone);
      const dayjsZoned = dayjs(date).tz(zone);
      const dayjsZonedEnd = dayjs(monthEnd).tz(zone);
      const luxonZoned = luxonDate.setZone(zone);
      const luxonZonedEnd = luxonEnd.setZone(zone);

      return compare({
        antejs: () => anteZoned.diff(anteZonedEnd, "d"),
        dayjs: () => dayjsZoned.diff(dayjsZonedEnd, "d"),
        luxon: () => luxonZoned.diff(luxonZonedEnd, "days").days,
      });
    })()
  );

  test(
    "months across time zones",
    (() => {
      const anteZoned = ante.tz(monthEnd, zone);
      const dayjsZoned = dayjs(monthEnd).tz(zone);
      const luxonZoned = luxonEnd.setZone(zone);

      return compare({
        antejs: () => anteDate.diff(anteZoned, "M"),
        dayjs: () => dayjsDate.diff(dayjsZoned, "M"),
        luxon: () => luxonDate.diff(luxonZoned, "months").months,
      });
    })()
  );

  test(
    "invalid",
    (() => {
      const anteInvalid = ante(null);
      const dayjsInvalid = dayjs(null);
      const momentInvalid = moment.invalid();

      return compare({
        antejs: () => anteDate.diff(anteInvalid, "d"),
        dayjs: () => dayjsDate.diff(dayjsInvalid, "d"),
        moment: () => momentDate.diff(momentInvalid, "d"),
      });
    })()
  );
});

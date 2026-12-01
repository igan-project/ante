import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date, monthEnd, zone } = fixtures;

describe("Units", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);

  test("get", async ({ bench }) => {
    await bench.compare(
      bench("antejs", () => anteDate.year() + anteDate.month() + anteDate.date()),
      bench("dayjs", () => dayjsDate.year() + dayjsDate.month() + dayjsDate.date()),
      bench("luxon", () => luxonDate.year + luxonDate.month + luxonDate.day),
      bench("moment", () => momentDate.year() + momentDate.month() + momentDate.date()),
      // NOTE: Getters are fast enough to overflow tinybench's samples array in the default 1s.
      { time: 250 }
    );
  });

  test("set", async ({ bench }) => {
    await bench.compare(
      bench("antejs", () => anteDate.month(0)),
      bench("dayjs", () => dayjsDate.month(0)),
      bench("luxon", () => luxonDate.set({ month: 1 })),
      // NOTE: moment is mutable, clone to match the immutable libraries.
      bench("moment", () => momentDate.clone().month(0))
    );
  });

  test("clone", async ({ bench }) => {
    await bench.compare(
      bench("antejs", () => anteDate.clone()),
      bench("dayjs", () => dayjsDate.clone()),
      // NOTE: luxon has no `clone`, `set` with no changes is the closest equivalent.
      bench("luxon", () => luxonDate.set({})),
      bench("moment", () => momentDate.clone())
    );
  });

  test("toISOString", async ({ bench }) => {
    await bench.compare(
      bench("antejs", () => anteDate.toISOString()),
      bench("dayjs", () => dayjsDate.toISOString()),
      bench("luxon", () => luxonDate.toUTC().toISO()),
      bench("moment", () => momentDate.toISOString())
    );
  });

  const timestamp = +date;
  const anteZoned = ante.tz(date, zone);
  const dayjsZoned = dayjs(date).tz(zone);
  const luxonZoned = luxonDate.setZone(zone);
  const anteUTC = ante(date).utc();
  const dayjsUTC = dayjs(date).utc();
  const luxonUTC = luxonDate.toUTC();
  const momentUTC = moment(date).utc();
  const anteEnd = ante(monthEnd);
  const dayjsEnd = dayjs(monthEnd);
  const luxonEnd = DateTime.fromJSDate(monthEnd);
  const momentEnd = moment(monthEnd);
  const anteInvalid = ante(null);
  const dayjsInvalid = dayjs(null);
  const momentInvalid = moment.invalid();

  // NOTE: The first read of a field computes them all (antejs is lazy, the others eager).
  test(
    "get cold",
    compare({
      antejs: () => ante(timestamp).hour(),
      dayjs: () => dayjs(timestamp).hour(),
      luxon: () => DateTime.fromMillis(timestamp).hour,
      moment: () => moment(timestamp).hour(),
    })
  );

  test(
    "get cold in a time zone",
    compare({
      antejs: () => ante.tz(timestamp, zone).hour(),
      dayjs: () => dayjs(timestamp).tz(zone).hour(),
      luxon: () => DateTime.fromMillis(timestamp, { zone }).hour,
    })
  );

  test(
    "get in UTC",
    compare(
      {
        antejs: () => anteUTC.hour() + anteUTC.date(),
        dayjs: () => dayjsUTC.hour() + dayjsUTC.date(),
        luxon: () => luxonUTC.hour + luxonUTC.day,
        moment: () => momentUTC.hour() + momentUTC.date(),
      },
      25
    )
  );

  test(
    "get in a time zone",
    compare(
      {
        antejs: () => anteZoned.hour() + anteZoned.date(),
        dayjs: () => dayjsZoned.hour() + dayjsZoned.date(),
        luxon: () => luxonZoned.hour + luxonZoned.day,
      },
      25
    )
  );

  test(
    "get with a unit",
    compare(
      {
        antejs: () => anteDate.get("hours"),
        dayjs: () => dayjsDate.get("hour"),
        luxon: () => luxonDate.get("hour"),
        moment: () => momentDate.get("hours"),
      },
      25
    )
  );

  test(
    "week and quarter",
    compare({
      antejs: () => anteDate.week() + anteDate.quarter(),
      dayjs: () => dayjsDate.isoWeek() + dayjsDate.quarter(),
      luxon: () => luxonDate.weekNumber + luxonDate.quarter,
      moment: () => momentDate.isoWeek() + momentDate.quarter(),
    })
  );

  test(
    "set the hour",
    compare({
      antejs: () => anteDate.hour(5),
      dayjs: () => dayjsDate.hour(5),
      luxon: () => luxonDate.set({ hour: 5 }),
      moment: () => momentDate.clone().hour(5),
    })
  );

  test(
    "set the year at the end of February",
    compare({
      antejs: () => anteEnd.month(1).year(2023),
      dayjs: () => dayjsEnd.month(1).year(2023),
      luxon: () => luxonEnd.set({ month: 2 }).set({ year: 2023 }),
      moment: () => momentEnd.clone().month(1).year(2023),
    })
  );

  test(
    "set with a unit",
    compare({
      antejs: () => anteDate.set("date", 1),
      dayjs: () => dayjsDate.set("date", 1),
      luxon: () => luxonDate.set({ day: 1 }),
      moment: () => momentDate.clone().set("date", 1),
    })
  );

  test(
    "set in UTC",
    compare({
      antejs: () => anteUTC.month(0),
      dayjs: () => dayjsUTC.month(0),
      luxon: () => luxonUTC.set({ month: 1 }),
      moment: () => momentUTC.clone().month(0),
    })
  );

  test(
    "set in a time zone",
    compare({
      antejs: () => anteZoned.month(0),
      dayjs: () => dayjsZoned.month(0),
      luxon: () => luxonZoned.set({ month: 1 }),
    })
  );

  test(
    "set the week",
    compare({
      antejs: () => anteDate.week(2),
      dayjs: () => dayjsDate.isoWeek(2),
      luxon: () => luxonDate.set({ weekNumber: 2 }),
      moment: () => momentDate.clone().isoWeek(2),
    })
  );

  test(
    "set invalid",
    compare({
      antejs: () => anteInvalid.month(0),
      dayjs: () => dayjsInvalid.month(0),
      moment: () => momentInvalid.clone().month(0),
    })
  );

  test(
    "isValid",
    compare(
      {
        antejs: () => anteDate.isValid(),
        dayjs: () => dayjsDate.isValid(),
        luxon: () => luxonDate.isValid,
        moment: () => momentDate.isValid(),
      },
      25
    )
  );

  test(
    "daysInMonth",
    compare({
      antejs: () => anteDate.daysInMonth(),
      dayjs: () => dayjsDate.daysInMonth(),
      luxon: () => luxonDate.daysInMonth,
      moment: () => momentDate.daysInMonth(),
    })
  );

  test(
    "utcOffset",
    compare({
      antejs: () => anteDate.utcOffset(),
      dayjs: () => dayjsDate.utcOffset(),
      luxon: () => luxonDate.offset,
      moment: () => momentDate.utcOffset(),
    })
  );

  test(
    "utcOffset in a time zone",
    compare({
      antejs: () => anteZoned.utcOffset(),
      dayjs: () => dayjsZoned.utcOffset(),
      luxon: () => luxonZoned.offset,
    })
  );

  // NOTE: Every unit accessor on its own, as a getter and as a setter (Day.js's `week()` is the
  // locale week, its `isoWeek()` is the equivalent of antejs's).
  const accessors = [
    ["millisecond", "millisecond", "millisecond", 5],
    ["second", "second", "second", 5],
    ["minute", "minute", "minute", 5],
    ["hour", "hour", "hour", 5],
    ["day", "day", "weekday", 2],
    ["week", "isoWeek", "weekNumber", 2],
    ["date", "date", "day", 5],
    ["month", "month", "month", 5],
    ["quarter", "quarter", "quarter", 2],
    ["year", "year", "year", 2020],
  ] as const;

  for (const [name, other, luxonName, value] of accessors) {
    test(
      `${name}()`,
      compare(
        {
          antejs: () => anteDate[name](),
          dayjs: () => dayjsDate[other](),
          luxon: () => luxonDate[luxonName],
          moment: () => momentDate[other](),
        },
        25
      )
    );

    test(
      `${name}(${value})`,
      compare(
        {
          antejs: () => anteDate[name](value),
          dayjs: () => dayjsDate[other](value),
          // NOTE: Luxon's weekday is 1 (Monday) to 7, and its month 1-indexed, close enough here.
          luxon: () => luxonDate.set({ [luxonName]: value }),
          moment: () => momentDate.clone()[other](value),
        },
        25
      )
    );
  }

  // NOTE: Milliseconds (absolute), dates and months (wall clock) in UTC and another time zone, the
  // system's is above.
  for (const [zoneName, anteValue, dayjsValue, luxonValue, momentValue] of [
    ["UTC", anteUTC, dayjsUTC, luxonUTC, momentUTC],
    ["a time zone", anteZoned, dayjsZoned, luxonZoned, undefined],
  ] as const) {
    for (const [name, luxonName] of [
      ["millisecond", "millisecond"],
      ["date", "day"],
      ["month", "month"],
    ] as const) {
      test(
        `${name}() in ${zoneName}`,
        compare(
          {
            antejs: () => anteValue[name](),
            dayjs: () => dayjsValue[name](),
            luxon: () => luxonValue[luxonName],
            ...(momentValue && { moment: () => momentValue[name]() }),
          },
          25
        )
      );

      test(
        `${name}(1) in ${zoneName}`,
        compare(
          {
            antejs: () => anteValue[name](1),
            dayjs: () => dayjsValue[name](1),
            luxon: () => luxonValue.set({ [luxonName]: 1 }),
            ...(momentValue && { moment: () => momentValue.clone()[name](1) }),
          },
          25
        )
      );
    }
  }

  test(
    "date(32) (overflow)",
    compare(
      {
        antejs: () => anteDate.date(32),
        dayjs: () => dayjsDate.date(32),
        moment: () => momentDate.clone().date(32),
      },
      25
    )
  );

  test(
    "hour(25) (overflow)",
    compare(
      {
        antejs: () => anteDate.hour(25),
        dayjs: () => dayjsDate.hour(25),
        moment: () => momentDate.clone().hour(25),
      },
      25
    )
  );

  test(
    "month(1) on January 31st (clamp)",
    compare(
      {
        antejs: () => anteEnd.month(1),
        dayjs: () => dayjsEnd.month(1),
        luxon: () => luxonEnd.set({ month: 2 }),
        moment: () => momentEnd.clone().month(1),
      },
      25
    )
  );

  // NOTE: Units are short (`D` and `M` are case-sensitive), long, plural or capitalized.
  for (const unit of ["h", "hour", "hours", "Hour", "M"] as const) {
    test(
      `get("${unit}")`,
      compare(
        {
          antejs: () => anteDate.get(unit),
          dayjs: () => dayjsDate.get(unit as "hour"),
          moment: () => momentDate.get(unit as "hour"),
        },
        25
      )
    );

    test(
      `set("${unit}", 1)`,
      compare(
        {
          antejs: () => anteDate.set(unit, 1),
          dayjs: () => dayjsDate.set(unit as "hour", 1),
          moment: () => momentDate.clone().set(unit as "hour", 1),
        },
        25
      )
    );
  }
});

import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { yuga, DateTime, dayjs, moment } = libraries;
const { date, iso, zone } = fixtures;

describe("Parsing", () => {
  test("now", async ({ bench }) => {
    await bench.compare(
      bench("yugajs", () => yuga()),
      bench("dayjs", () => dayjs()),
      bench("luxon", () => DateTime.now()),
      bench("moment", () => moment())
    );
  });

  test("Date", async ({ bench }) => {
    await bench.compare(
      bench("yugajs", () => yuga(date)),
      bench("dayjs", () => dayjs(date)),
      bench("luxon", () => DateTime.fromJSDate(date)),
      bench("moment", () => moment(date))
    );
  });

  test("timestamp", async ({ bench }) => {
    const timestamp = +date;

    await bench.compare(
      bench("yugajs", () => yuga(timestamp)),
      bench("dayjs", () => dayjs(timestamp)),
      bench("luxon", () => DateTime.fromMillis(timestamp)),
      bench("moment", () => moment(timestamp))
    );
  });

  test("ISO 8601 string", async ({ bench }) => {
    await bench.compare(
      bench("yugajs", () => yuga(iso)),
      bench("dayjs", () => dayjs(iso)),
      bench("luxon", () => DateTime.fromISO(iso)),
      bench("moment", () => moment(iso))
    );
  });

  test("custom format", async ({ bench }) => {
    const value = "2024-05-15 03:15 PM";

    await bench.compare(
      bench("yugajs", () => yuga(value, "YYYY-MM-DD hh:mm A")),
      bench("dayjs", () => dayjs(value, "YYYY-MM-DD hh:mm A")),
      bench("luxon", () => DateTime.fromFormat(value, "yyyy-MM-dd hh:mm a")),
      bench("moment", () => moment(value, "YYYY-MM-DD hh:mm A"))
    );
  });

  const offset = "2024-05-15T12:20:30.000+02:00";
  const local = "2024-05-15 10:20:30";
  const zoned = Temporal.ZonedDateTime.from("2024-05-15T10:20:30+02:00[Europe/Berlin]");

  test(
    "ISO 8601 string in UTC",
    compare({
      yugajs: () => yuga(iso, { utc: true }),
      dayjs: () => dayjs.utc(iso),
      luxon: () => DateTime.fromISO(iso, { zone: "utc" }),
      moment: () => moment.utc(iso),
    })
  );

  test(
    "offset string",
    compare({
      yugajs: () => yuga(offset),
      dayjs: () => dayjs(offset),
      luxon: () => DateTime.fromISO(offset),
      moment: () => moment(offset),
    })
  );

  test(
    "local string",
    compare({
      yugajs: () => yuga(local),
      dayjs: () => dayjs(local),
      luxon: () => DateTime.fromSQL(local),
      moment: () => moment(local),
    })
  );

  test(
    "local string in a time zone",
    compare({
      yugajs: () => yuga.tz(local, zone),
      dayjs: () => dayjs.tz(local, zone),
      luxon: () => DateTime.fromSQL(local, { zone }),
    })
  );

  test(
    "invalid string",
    compare({
      yugajs: () => yuga("not a date"),
      dayjs: () => dayjs("not a date"),
      luxon: () => DateTime.fromISO("not a date"),
    })
  );

  const yugaDate = yuga(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);

  test(
    "instance",
    compare({
      yugajs: () => yuga(yugaDate),
      dayjs: () => dayjs(dayjsDate),
      luxon: () => DateTime.fromMillis(luxonDate.toMillis(), { zone: luxonDate.zone }),
      moment: () => moment(momentDate),
    })
  );

  test(
    "null (invalid)",
    compare({
      yugajs: () => yuga(null),
      dayjs: () => dayjs(null),
      luxon: () => DateTime.invalid("null"),
      moment: () => moment.invalid(),
    })
  );

  test(
    "unix seconds",
    compare({
      yugajs: () => yuga.unix(1715767230),
      dayjs: () => dayjs.unix(1715767230),
      luxon: () => DateTime.fromSeconds(1715767230),
      moment: () => moment.unix(1715767230),
    })
  );

  test(
    "Temporal.ZonedDateTime",
    compare({
      yugajs: () => yuga(zoned),
      luxon: () => DateTime.fromMillis(zoned.epochMilliseconds, { zone: zoned.timeZoneId }),
    })
  );

  test(
    "Temporal.PlainDate",
    compare({
      yugajs: () => yuga(Temporal.PlainDate.from("2024-05-15")),
      luxon: () => DateTime.fromObject({ year: 2024, month: 5, day: 15 }),
    })
  );

  test(
    "custom format with month names",
    compare({
      yugajs: () => yuga("15 May 2024", "D MMM YYYY"),
      dayjs: () => dayjs("15 May 2024", "D MMM YYYY"),
      luxon: () => DateTime.fromFormat("15 May 2024", "d MMM yyyy"),
      moment: () => moment("15 May 2024", "D MMM YYYY"),
    })
  );

  test(
    "custom format with an offset",
    compare({
      yugajs: () => yuga(offset, "YYYY-MM-DDTHH:mm:ss.SSSZ"),
      dayjs: () => dayjs(offset, "YYYY-MM-DDTHH:mm:ss.SSSZ"),
      luxon: () => DateTime.fromFormat(offset, "yyyy-MM-dd'T'HH:mm:ss.SSSZZ"),
      moment: () => moment(offset, "YYYY-MM-DDTHH:mm:ss.SSSZ"),
    })
  );

  test(
    "custom format in a locale (fr)",
    compare({
      yugajs: () => yuga("15 mai 2024", "D MMMM YYYY", "fr"),
      dayjs: () => dayjs("15 mai 2024", "D MMMM YYYY", "fr"),
      luxon: () => DateTime.fromFormat("15 mai 2024", "d MMMM yyyy", { locale: "fr" }),
      moment: () => moment("15 mai 2024", "D MMMM YYYY", "fr"),
    })
  );

  test(
    "custom format with missing fields",
    compare({
      yugajs: () => yuga("10:20", "HH:mm"),
      dayjs: () => dayjs("10:20", "HH:mm"),
      luxon: () => DateTime.fromFormat("10:20", "HH:mm"),
      moment: () => moment("10:20", "HH:mm"),
    })
  );
});

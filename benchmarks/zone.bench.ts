import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { yuga, DateTime, dayjs, moment } = libraries;
const { date, zone } = fixtures;

describe("Time zones & Temporal", () => {
  const yugaDate = yuga(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);
  const yugaZoned = yuga.tz(date, zone);
  const timestamp = +date;
  // NOTE: Epochs in the summer and the winter, every other lookup misses the cached offset.
  const winter = Date.UTC(2024, 0, 15, 10);
  let toggle = 0;
  const next = () => {
    toggle ^= 1;

    return toggle ? timestamp : winter;
  };

  test(
    "tz (create a wall clock in a time zone)",
    compare({
      yugajs: () => yuga.tz("2024-05-15 10:20", zone),
      dayjs: () => dayjs.tz("2024-05-15 10:20", zone),
      luxon: () => DateTime.fromSQL("2024-05-15 10:20", { zone }),
    })
  );

  test(
    "tz with a format",
    compare({
      yugajs: () => yuga.tz("15/05/2024 10:20", "DD/MM/YYYY HH:mm", zone),
      dayjs: () => dayjs.tz("15/05/2024 10:20", "DD/MM/YYYY HH:mm", zone),
      luxon: () => DateTime.fromFormat("15/05/2024 10:20", "dd/MM/yyyy HH:mm", { zone }),
    })
  );

  test(
    "tz with a moment",
    compare({
      yugajs: () => yuga.tz(timestamp, zone),
      dayjs: () => dayjs.tz(timestamp, zone),
      luxon: () => DateTime.fromMillis(timestamp, { zone }),
    })
  );

  test(
    ".tz(zone) (convert)",
    compare({
      yugajs: () => yugaDate.tz(zone),
      dayjs: () => dayjsDate.tz(zone),
      luxon: () => luxonDate.setZone(zone),
    })
  );

  test(
    ".tz(zone, true) (keep the local time)",
    compare({
      yugajs: () => yugaDate.tz(zone, true),
      dayjs: () => dayjsDate.tz(zone, true),
      luxon: () => luxonDate.setZone(zone, { keepLocalTime: true }),
    })
  );

  test(
    ".tz() (get the time zone)",
    compare(
      {
        yugajs: () => yugaZoned.tz(),
        luxon: () => luxonDate.zoneName,
      },
      25
    )
  );

  test(
    "utc",
    compare({
      yugajs: () => yugaDate.utc(),
      dayjs: () => dayjsDate.utc(),
      luxon: () => luxonDate.toUTC(),
      moment: () => momentDate.clone().utc(),
    })
  );

  test(
    "local",
    compare({
      yugajs: () => yugaZoned.local(),
      dayjs: () => dayjsDate.utc().local(),
      luxon: () => luxonDate.toLocal(),
      moment: () => momentDate.clone().local(),
    })
  );

  test(
    "fields with a cold offset cache",
    compare({
      yugajs: () => yuga.tz(next(), zone).hour(),
      dayjs: () => dayjs(next()).tz(zone).hour(),
      luxon: () => DateTime.fromMillis(next(), { zone }).hour,
    })
  );

  test(
    "toTemporal (cold)",
    compare({
      yugajs: () => yuga(timestamp).toTemporal(),
      luxon: () => DateTime.fromMillis(timestamp).toObject(),
    })
  );

  test(
    "toTemporal (warm)",
    compare(
      {
        yugajs: () => yugaDate.toTemporal(),
      },
      25
    )
  );

  test(
    "toInstant",
    compare({
      yugajs: () => yugaDate.toInstant(),
    })
  );

  test(
    "toPlainDate",
    compare({
      yugajs: () => yugaDate.toPlainDate(),
      luxon: () => luxonDate.toISODate(),
    })
  );
});

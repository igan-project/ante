import { describe, test } from "vitest";
import { batch, compare, fixtures, libraries } from "./libraries.js";

const { yuga, DateTime, dayjs, moment } = libraries;
const { date, zone } = fixtures;

describe("Time zones & Temporal", () => {
  const yugaDate = yuga(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);
  const yugaZoned = yuga.tz(date, zone);
  const luxonZoned = luxonDate.setZone(zone);
  const yugaUTC = yugaDate.utc();
  const dayjsUTC = dayjsDate.utc();
  const luxonUTC = luxonDate.toUTC();
  const momentUTC = momentDate.clone().utc();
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
    "tz with a moment (×100)",
    batch({
      yugajs: () => yuga.tz(timestamp, zone),
      dayjs: () => dayjs.tz(timestamp, zone),
      luxon: () => DateTime.fromMillis(timestamp, { zone }),
    })
  );

  test(
    ".tz(zone) (convert) (×100)",
    batch({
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
    ".tz() (get the time zone) (×100)",
    batch({
      yugajs: () => yugaZoned.tz(),
      luxon: () => luxonZoned.zoneName,
    })
  );

  test(
    "utc (×100)",
    batch({
      yugajs: () => yugaDate.utc(),
      dayjs: () => dayjsDate.utc(),
      luxon: () => luxonDate.toUTC(),
      moment: () => momentDate.clone().utc(),
    })
  );

  // NOTE: From UTC, every library converts.
  test(
    "local (×100)",
    batch({
      yugajs: () => yugaUTC.local(),
      dayjs: () => dayjsUTC.local(),
      luxon: () => luxonUTC.toLocal(),
      moment: () => momentUTC.clone().local(),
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
    })
  );

  test(
    "toTemporal (warm) (×100)",
    batch({
      yugajs: () => yugaDate.toTemporal(),
    })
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
    })
  );
});

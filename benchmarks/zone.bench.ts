import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date, zone } = fixtures;

describe("Time zones & Temporal", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);
  const anteZoned = ante.tz(date, zone);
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
      antejs: () => ante.tz("2024-05-15 10:20", zone),
      dayjs: () => dayjs.tz("2024-05-15 10:20", zone),
      luxon: () => DateTime.fromSQL("2024-05-15 10:20", { zone }),
    })
  );

  test(
    "tz with a format",
    compare({
      antejs: () => ante.tz("15/05/2024 10:20", "DD/MM/YYYY HH:mm", zone),
      dayjs: () => dayjs.tz("15/05/2024 10:20", "DD/MM/YYYY HH:mm", zone),
      luxon: () => DateTime.fromFormat("15/05/2024 10:20", "dd/MM/yyyy HH:mm", { zone }),
    })
  );

  test(
    "tz with a moment",
    compare({
      antejs: () => ante.tz(timestamp, zone),
      dayjs: () => dayjs.tz(timestamp, zone),
      luxon: () => DateTime.fromMillis(timestamp, { zone }),
    })
  );

  test(
    ".tz(zone) (convert)",
    compare({
      antejs: () => anteDate.tz(zone),
      dayjs: () => dayjsDate.tz(zone),
      luxon: () => luxonDate.setZone(zone),
    })
  );

  test(
    ".tz(zone, true) (keep the local time)",
    compare({
      antejs: () => anteDate.tz(zone, true),
      dayjs: () => dayjsDate.tz(zone, true),
      luxon: () => luxonDate.setZone(zone, { keepLocalTime: true }),
    })
  );

  test(
    ".tz() (get the time zone)",
    compare(
      {
        antejs: () => anteZoned.tz(),
        luxon: () => luxonDate.zoneName,
      },
      25
    )
  );

  test(
    "utc",
    compare({
      antejs: () => anteDate.utc(),
      dayjs: () => dayjsDate.utc(),
      luxon: () => luxonDate.toUTC(),
      moment: () => momentDate.clone().utc(),
    })
  );

  test(
    "local",
    compare({
      antejs: () => anteZoned.local(),
      dayjs: () => dayjsDate.utc().local(),
      luxon: () => luxonDate.toLocal(),
      moment: () => momentDate.clone().local(),
    })
  );

  test(
    "fields with a cold offset cache",
    compare({
      antejs: () => ante.tz(next(), zone).hour(),
      dayjs: () => dayjs(next()).tz(zone).hour(),
      luxon: () => DateTime.fromMillis(next(), { zone }).hour,
    })
  );

  test(
    "toTemporal (cold)",
    compare({
      antejs: () => ante(timestamp).toTemporal(),
      luxon: () => DateTime.fromMillis(timestamp).toObject(),
    })
  );

  test(
    "toTemporal (warm)",
    compare(
      {
        antejs: () => anteDate.toTemporal(),
      },
      25
    )
  );

  test(
    "toInstant",
    compare({
      antejs: () => anteDate.toInstant(),
    })
  );

  test(
    "toPlainDate",
    compare({
      antejs: () => anteDate.toPlainDate(),
      luxon: () => luxonDate.toISODate(),
    })
  );
});

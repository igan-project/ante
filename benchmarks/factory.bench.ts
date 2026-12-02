import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { yuga, DateTime, dayjs, moment } = libraries;
const { date } = fixtures;
const extension = () => {};

describe("Factory", () => {
  const yugaDate = yuga(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);

  test(
    "isYuga",
    compare(
      {
        yugajs: () => yuga.isYuga(yugaDate),
        dayjs: () => dayjs.isDayjs(dayjsDate),
        luxon: () => DateTime.isDateTime(luxonDate),
        moment: () => moment.isMoment(momentDate),
      },
      25
    )
  );

  test(
    "isYuga of another value",
    compare(
      {
        yugajs: () => yuga.isYuga(date),
        dayjs: () => dayjs.isDayjs(date),
        luxon: () => DateTime.isDateTime(date),
        moment: () => moment.isMoment(date),
      },
      25
    )
  );

  test(
    "create with options",
    compare({
      yugajs: () => yuga(date, { utc: true }),
      dayjs: () => dayjs(date, { utc: true }),
      luxon: () => DateTime.fromJSDate(date, { zone: "utc" }),
      moment: () => moment.utc(date),
    })
  );

  test(
    "extend (installed already)",
    compare({
      yugajs: () => yuga.extend(extension),
      dayjs: () => dayjs.extend(extension),
    })
  );

  test(
    "extend (first install)",
    compare(
      {
        // NOTE: A new extension every time, each is installed once.
        yugajs: () => yuga.extend(() => {}),
        dayjs: () => dayjs.extend(() => {}),
      },
      25
    )
  );

  test(
    "plug (first install)",
    compare(
      {
        yugajs: () => yuga.plug(() => {}),
      },
      25
    )
  );

  test(
    "plug (installed already)",
    compare(
      {
        yugajs: () => yuga.plug(extension),
      },
      25
    )
  );

  test(
    "unix",
    compare(
      {
        yugajs: () => yuga.unix(1715767230),
        dayjs: () => dayjs.unix(1715767230),
        luxon: () => DateTime.fromSeconds(1715767230),
        moment: () => moment.unix(1715767230),
      },
      25
    )
  );
});

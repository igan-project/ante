import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date } = fixtures;
const extension = () => {};

describe("Factory", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);

  test(
    "isAnte",
    compare(
      {
        antejs: () => ante.isAnte(anteDate),
        dayjs: () => dayjs.isDayjs(dayjsDate),
        luxon: () => DateTime.isDateTime(luxonDate),
        moment: () => moment.isMoment(momentDate),
      },
      25
    )
  );

  test(
    "isAnte of another value",
    compare(
      {
        antejs: () => ante.isAnte(date),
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
      antejs: () => ante(date, { utc: true }),
      dayjs: () => dayjs(date, { utc: true }),
      luxon: () => DateTime.fromJSDate(date, { zone: "utc" }),
      moment: () => moment.utc(date),
    })
  );

  test(
    "extend (installed already)",
    compare({
      antejs: () => ante.extend(extension),
      dayjs: () => dayjs.extend(extension),
    })
  );

  test(
    "extend (first install)",
    compare(
      {
        // NOTE: A new extension every time, each is installed once.
        antejs: () => ante.extend(() => {}),
        dayjs: () => dayjs.extend(() => {}),
      },
      25
    )
  );

  test(
    "plug (first install)",
    compare(
      {
        antejs: () => ante.plug(() => {}),
      },
      25
    )
  );

  test(
    "plug (installed already)",
    compare(
      {
        antejs: () => ante.plug(extension),
      },
      25
    )
  );

  test(
    "unix",
    compare(
      {
        antejs: () => ante.unix(1715767230),
        dayjs: () => dayjs.unix(1715767230),
        luxon: () => DateTime.fromSeconds(1715767230),
        moment: () => moment.unix(1715767230),
      },
      25
    )
  );
});

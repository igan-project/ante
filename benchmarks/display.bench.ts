import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date, zone } = fixtures;

describe("Display", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);
  const timestamp = +date;

  test(
    "format default",
    compare({
      antejs: () => anteDate.format(),
      dayjs: () => dayjsDate.format(),
      luxon: () => luxonDate.toISO({ suppressMilliseconds: true }),
      moment: () => momentDate.format(),
    })
  );

  test(
    "format numbers",
    compare({
      antejs: () => anteDate.format("YYYY-MM-DD HH:mm:ss.SSS"),
      dayjs: () => dayjsDate.format("YYYY-MM-DD HH:mm:ss.SSS"),
      luxon: () => luxonDate.toFormat("yyyy-MM-dd HH:mm:ss.SSS"),
      moment: () => momentDate.format("YYYY-MM-DD HH:mm:ss.SSS"),
    })
  );

  test(
    "format names",
    compare({
      antejs: () => anteDate.format("dddd, MMMM D YYYY h:mm A"),
      dayjs: () => dayjsDate.format("dddd, MMMM D YYYY h:mm A"),
      luxon: () => luxonDate.toFormat("cccc, MMMM d yyyy h:mm a"),
      moment: () => momentDate.format("dddd, MMMM D YYYY h:mm A"),
    })
  );

  test(
    "format names in a locale (fr)",
    (() => {
      const anteFrench = anteDate.locale("fr");
      const dayjsFrench = dayjsDate.locale("fr");
      const luxonFrench = luxonDate.setLocale("fr");
      const momentFrench = momentDate.clone().locale("fr");

      return compare({
        antejs: () => anteFrench.format("dddd D MMMM YYYY"),
        dayjs: () => dayjsFrench.format("dddd D MMMM YYYY"),
        luxon: () => luxonFrench.toFormat("cccc d MMMM yyyy"),
        moment: () => momentFrench.format("dddd D MMMM YYYY"),
      });
    })()
  );

  test(
    "format ordinals, quarters and weeks",
    compare({
      antejs: () => anteDate.format("Do Q w W"),
      dayjs: () => dayjsDate.format("Do Q w W"),
      luxon: () => luxonDate.toFormat("d q n W"),
      moment: () => momentDate.format("Do Q w W"),
    })
  );

  test(
    "format escaped text",
    compare({
      antejs: () => anteDate.format("[Today is] dddd"),
      dayjs: () => dayjsDate.format("[Today is] dddd"),
      luxon: () => luxonDate.toFormat("'Today is' cccc"),
      moment: () => momentDate.format("[Today is] dddd"),
    })
  );

  test(
    "format a new instance",
    compare({
      antejs: () => ante(timestamp).format("YYYY-MM-DD"),
      dayjs: () => dayjs(timestamp).format("YYYY-MM-DD"),
      luxon: () => DateTime.fromMillis(timestamp).toFormat("yyyy-MM-dd"),
      moment: () => moment(timestamp).format("YYYY-MM-DD"),
    })
  );

  test(
    "format in UTC",
    (() => {
      const anteUTC = anteDate.utc();
      const dayjsUTC = dayjsDate.utc();
      const luxonUTC = luxonDate.toUTC();
      const momentUTC = momentDate.clone().utc();

      return compare({
        antejs: () => anteUTC.format(),
        dayjs: () => dayjsUTC.format(),
        luxon: () => luxonUTC.toISO({ suppressMilliseconds: true }),
        moment: () => momentUTC.format(),
      });
    })()
  );

  test(
    "format in a time zone",
    (() => {
      const anteZoned = ante.tz(date, zone);
      const dayjsZoned = dayjsDate.tz(zone);
      const luxonZoned = luxonDate.setZone(zone);

      return compare({
        antejs: () => anteZoned.format(),
        dayjs: () => dayjsZoned.format(),
        luxon: () => luxonZoned.toISO({ suppressMilliseconds: true }),
      });
    })()
  );

  test(
    "format invalid",
    (() => {
      const anteInvalid = ante(null);
      const dayjsInvalid = dayjs(null);
      const momentInvalid = moment.invalid();

      return compare({
        antejs: () => anteInvalid.format("YYYY"),
        dayjs: () => dayjsInvalid.format("YYYY"),
        luxon: () => DateTime.invalid("null").toFormat("yyyy"),
        moment: () => momentInvalid.format("YYYY"),
      });
    })()
  );

  test(
    "toString",
    compare({
      antejs: () => anteDate.toString(),
      dayjs: () => dayjsDate.toString(),
      luxon: () => luxonDate.toString(),
      moment: () => momentDate.toString(),
    })
  );

  test(
    "toUTCString",
    compare({
      antejs: () => anteDate.toUTCString(),
      dayjs: () => dayjsDate.toString(),
      luxon: () => luxonDate.toHTTP(),
      moment: () => momentDate.toDate().toUTCString(),
    })
  );

  test(
    "toJSON",
    compare({
      antejs: () => anteDate.toJSON(),
      dayjs: () => dayjsDate.toJSON(),
      luxon: () => luxonDate.toJSON(),
      moment: () => momentDate.toJSON(),
    })
  );

  test(
    "toDate",
    compare({
      antejs: () => anteDate.toDate(),
      dayjs: () => dayjsDate.toDate(),
      luxon: () => luxonDate.toJSDate(),
      moment: () => momentDate.toDate(),
    })
  );

  test(
    "valueOf",
    compare(
      {
        antejs: () => anteDate.valueOf(),
        dayjs: () => dayjsDate.valueOf(),
        luxon: () => luxonDate.valueOf(),
        moment: () => momentDate.valueOf(),
      },
      25
    )
  );

  test(
    "unix",
    compare({
      antejs: () => anteDate.unix(),
      dayjs: () => dayjsDate.unix(),
      luxon: () => luxonDate.toUnixInteger(),
      moment: () => momentDate.unix(),
    })
  );

  test(
    "get the string (get())",
    compare({
      antejs: () => anteDate.get(),
    })
  );
});

import { describe, test } from "vitest";
import { batch, compare, fixtures, libraries } from "./libraries.js";

const { yuga, DateTime, Settings, dayjs, moment } = libraries;
const { date } = fixtures;

describe("Locale", () => {
  const yugaDate = yuga(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);

  test(
    "get the instance's locale (×100)",
    batch({
      yugajs: () => yugaDate.locale(),
      dayjs: () => dayjsDate.locale(),
      luxon: () => luxonDate.locale,
      moment: () => momentDate.locale(),
    })
  );

  test(
    "switch the instance's locale (registered)",
    compare({
      yugajs: () => yugaDate.locale("fr"),
      dayjs: () => dayjsDate.locale("fr"),
      luxon: () => luxonDate.setLocale("fr"),
      moment: () => momentDate.clone().locale("fr"),
    })
  );

  test(
    "get the global locale (×100)",
    batch({
      yugajs: () => yuga.locale(),
      dayjs: () => dayjs.locale(),
      moment: () => moment.locale(),
    })
  );

  test(
    "set the global locale and back (×100)",
    batch({
      yugajs: () => yuga.locale(yuga.locale("fr") && "en"),
      dayjs: () => dayjs.locale(dayjs.locale("fr") && "en"),
      moment: () => moment.locale(moment.locale("fr") && "en"),
    })
  );

  // NOTE: A locale is built out of Intl on its first use, then registered (cold versus warm). Luxon
  // caches its locales and Intl formatters, they're reset every time. Day.js and Moment.js have no
  // equivalent, their locales are files.
  test(
    "build a locale out of Intl (cold)",
    compare({
      yugajs: () => {
        delete yuga.locales["de"];

        return yuga.locale("de", undefined, true);
      },
      luxon: () => {
        Settings.resetCaches();

        return DateTime.now().setLocale("de").toFormat("MMMM");
      },
    })
  );

  test(
    "create an instance in a locale",
    compare({
      yugajs: () => yuga(date, { locale: "fr" }),
      dayjs: () => dayjs(date, { locale: "fr" }),
      luxon: () => DateTime.fromJSDate(date).setLocale("fr"),
      moment: () => moment(date).locale("fr"),
    })
  );

  test(
    "format in en versus fr (×100)",
    (() => {
      const yugaFrench = yugaDate.locale("fr");

      return batch({
        yugajs: () => yugaDate.format("MMMM"),
        "yugajs (fr)": () => yugaFrench.format("MMMM"),
      });
    })()
  );
});

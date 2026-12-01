import { describe, test } from "vitest";
import { compare, fixtures, libraries } from "./libraries.js";

const { ante, DateTime, dayjs, moment } = libraries;
const { date } = fixtures;

describe("Locale", () => {
  const anteDate = ante(date);
  const dayjsDate = dayjs(date);
  const luxonDate = DateTime.fromJSDate(date);
  const momentDate = moment(date);

  test(
    "get the instance's locale",
    compare(
      {
        antejs: () => anteDate.locale(),
        dayjs: () => dayjsDate.locale(),
        luxon: () => luxonDate.locale,
        moment: () => momentDate.locale(),
      },
      25
    )
  );

  test(
    "switch the instance's locale (registered)",
    compare({
      antejs: () => anteDate.locale("fr"),
      dayjs: () => dayjsDate.locale("fr"),
      luxon: () => luxonDate.setLocale("fr"),
      moment: () => momentDate.clone().locale("fr"),
    })
  );

  test(
    "get the global locale",
    compare(
      {
        antejs: () => ante.locale(),
        dayjs: () => dayjs.locale(),
        moment: () => moment.locale(),
      },
      25
    )
  );

  test(
    "set the global locale and back",
    compare({
      antejs: () => ante.locale(ante.locale("fr") && "en"),
      dayjs: () => dayjs.locale(dayjs.locale("fr") && "en"),
      moment: () => moment.locale(moment.locale("fr") && "en"),
    })
  );

  // NOTE: A locale is built out of Intl on its first use, then registered (cold versus warm).
  test(
    "build a locale out of Intl (cold)",
    compare({
      antejs: () => {
        delete ante.locales["de"];

        return ante.locale("de", undefined, true);
      },
      luxon: () => DateTime.now().setLocale("de").toFormat("MMMM"),
    })
  );

  test(
    "create an instance in a locale",
    compare({
      antejs: () => ante(date, { locale: "fr" }),
      dayjs: () => dayjs(date, { locale: "fr" }),
      luxon: () => DateTime.fromJSDate(date).setLocale("fr"),
      moment: () => moment(date).locale("fr"),
    })
  );

  test(
    "format in en versus fr",
    (() => {
      const anteFrench = anteDate.locale("fr");

      return compare({
        antejs: () => anteDate.format("MMMM"),
        "antejs (fr)": () => anteFrench.format("MMMM"),
      });
    })()
  );
});

import dayjs from "dayjs";
import * as module from "antejs";
import { Ante, ante } from "antejs";
import { defineExtension } from "antejs/extension";
import { definePlugin } from "antejs/plugin";
import moment from "moment";
import { inspect } from "node:util";
import { describe, expect, it, vi } from "vitest";

describe("Sanity", () => {
  it("Should be an ante", () => expect(ante.isAnte(ante())).toBeTruthy());

  it("Should equal each other", () => {
    const date = new Date();

    expect(+ante(date) === +ante(date)).toBeTruthy();
    expect(ante(date) === ante(date)).toBeFalsy();
  });

  it("Should be backed by Temporal", () => {
    expect(ante().$Temporal).toBeInstanceOf(Temporal.ZonedDateTime);
    expect(ante(null).$Temporal).toBeNull();
    expect(ante.plug).toBeTypeOf("function");
  });

  it("Should contain time value function (`millisecond()`, `second()`, `minute()` etc..)", () => {
    expect(ante().millisecond()).toBeDefined();
    expect(ante().second()).toBeDefined();
    expect(ante().minute()).toBeDefined();
    expect(ante().hour()).toBeDefined();
    expect(ante().day()).toBeDefined();
    expect(ante().week()).toBeDefined();
    expect(ante().month()).toBeDefined();
    expect(ante().quarter()).toBeDefined();
    expect(ante().year()).toBeDefined();
  });
});

describe("Public API", () => {
  it("Should add, subtract, start and end units", () => {
    const instance = ante("2024-01-31 10:20");

    expect(instance.add(1, "month").date()).toBe(29);
    expect(instance.subtract(1, "day").date()).toBe(30);
    expect(instance.startOf("month").date()).toBe(1);
    expect(instance.endOf("day").hour()).toBe(23);
    expect(instance.startOf("isoWeek").day()).toBe(1);
  });

  it("Should diff and compare", () => {
    expect(ante("2024-05-15").diff("2024-01-31", "month", true)).toBeCloseTo(3.48, 2);
    expect(ante("2024-02-29").diff("2024-01-31", "month", { exact: true })).toBe(1);
    expect(ante("2024-05-13").isSame("2024-05-12", "week")).toBe(true);
    expect(ante("2024-05-13").isBefore("2024-05-14", "day")).toBe(true);
    expect(ante("2024-05-13").isAfter("2024-05-12")).toBe(true);
  });

  it("Should format in locales", () => {
    expect(ante("2024-05-15 13:00").format("dddd, MMMM Do YYYY h A")).toBe(
      "Wednesday, May 15th 2024 1 PM"
    );
    expect(ante("2024-05-15").locale("fr").format("dddd D MMMM")).toBe("mercredi 15 mai");
    expect(ante("2024-05-15", { locale: "de" }).locale()).toBe("de");
    expect(ante.locale()).toBe("en");
    expect(ante.Ls).toBe(ante.locales);
    expect(ante.en.name).toBe("en");
  });

  it("Should parse formats, options and time zones", () => {
    expect(+ante("15 mai 2024", "D MMMM YYYY", "fr")).toBe(+ante("2024-05-15"));
    expect(+ante("2024-05-15T10:20:30+02:00", "YYYY-MM-DDTHH:mm:ssZ")).toBe(
      Date.UTC(2024, 4, 15, 8, 20, 30)
    );
    expect(+ante("2024-05-15 10:20", { utc: true })).toBe(Date.UTC(2024, 4, 15, 10, 20));
    expect(ante.tz("2024-05-15 10:20", "Asia/Tokyo").toISOString()).toBe(
      "2024-05-15T01:20:00.000Z"
    );
    expect(ante("2024-05-15T10:00:00Z").tz("Asia/Tokyo").hour()).toBe(19);
    expect(ante().utc().tz()).toBe("UTC");
    expect(ante().utc().local().$zone).toBeUndefined();
  });

  it("Should convert to Temporal", () => {
    const zoned = Temporal.ZonedDateTime.from("2024-05-15T10:20+09:00[Asia/Tokyo]");

    expect(ante(zoned).toTemporal()).toBe(zoned);
    expect(ante(zoned).toInstant().equals(zoned.toInstant())).toBe(true);
    expect(ante(zoned).toPlainDate().equals(zoned.toPlainDate())).toBe(true);
  });

  it("Should inspect readably", () => {
    expect(inspect(ante.tz("2024-05-15 10:20:30.040", "Asia/Kolkata"))).toBe(
      "Ante<2024-05-15T10:20:30.040+05:30 Asia/Kolkata>"
    );
  });
});

// NOTE: The same smoke tests as `tests/unit/sanity.test.ts`, against the built bundle.

/**
 * What a call returns: an instance, a primitive (by `typeof`) or an instance of a class.
 */
type Kind =
  | "ante"
  | "number"
  | "string"
  | "boolean"
  | "Date"
  | "ZonedDateTime"
  | "Instant"
  | "PlainDate";

/**
 * The kind of a value, see `Kind`.
 */
const kindOf = (value: unknown): string => {
  if (ante.isAnte(value)) return "ante";
  if (value instanceof Date) return "Date";
  if (value instanceof Temporal.ZonedDateTime) return "ZonedDateTime";
  if (value instanceof Temporal.Instant) return "Instant";
  if (value instanceof Temporal.PlainDate) return "PlainDate";

  return typeof value;
};

/**
 * What a call answers for an invalid instance, by the kind it returns for a valid one: invalid
 * instances and dates, `NaN`, `false`, and a `RangeError` for the Temporal conversions.
 */
const invalidAnswers: Record<Kind, string> = {
  ante: "invalid",
  number: "NaN",
  string: "string",
  boolean: "false",
  Date: "invalid",
  ZonedDateTime: "RangeError",
  Instant: "RangeError",
  PlainDate: "RangeError",
};

/**
 * What a call answered for an invalid instance, see `invalidAnswers`.
 */
const invalidAnswerOf = (call: () => unknown): string => {
  try {
    const result = call();

    if (ante.isAnte(result)) return result.isValid() ? "valid" : "invalid";
    if (result instanceof Date) return Number.isNaN(result.getTime()) ? "invalid" : "valid";
    if (typeof result === "number") return Number.isNaN(result) ? "NaN" : "number";
    if (result === null) return "null";

    return typeof result === "boolean" ? String(result) : typeof result;
  } catch (error) {
    return error instanceof RangeError ? "RangeError" : "error";
  }
};

/**
 * Every instance method, called with representative arguments, and the kind of value it returns.
 */
const calls: [name: string, call: (instance: ante.Ante) => unknown, kind: Kind][] = [
  ["clone()", (instance) => instance.clone(), "ante"],
  ["get()", (instance) => instance.get(), "string"],
  ["get(unit)", (instance) => instance.get("month"), "number"],
  ["set(unit, value)", (instance) => instance.set("month", 13), "ante"],
  ...(
    [
      "millisecond",
      "second",
      "minute",
      "hour",
      "day",
      "week",
      "date",
      "month",
      "quarter",
      "year",
    ] as const
  ).flatMap((unit): [string, (instance: ante.Ante) => unknown, Kind][] => [
    [`${unit}()`, (instance) => instance[unit](), "number"],
    [`${unit}(value)`, (instance) => instance[unit](2), "ante"],
  ]),
  ["add(value, unit)", (instance) => instance.add(1, "month"), "ante"],
  ["add(value)", (instance) => instance.add(1), "ante"],
  ["subtract(value, unit)", (instance) => instance.subtract(1.5, "week"), "ante"],
  ["startOf(unit)", (instance) => instance.startOf("quarter"), "ante"],
  ["endOf(unit)", (instance) => instance.endOf("isoWeek"), "ante"],
  ["isBefore(that)", (instance) => instance.isBefore(0), "boolean"],
  ["isSameOrBefore(that, unit)", (instance) => instance.isSameOrBefore(0, "day"), "boolean"],
  ["isSame(that, unit)", (instance) => instance.isSame(instance, "year"), "boolean"],
  ["isSameOrAfter(that, unit)", (instance) => instance.isSameOrAfter(0, "M"), "boolean"],
  ["isAfter(that)", (instance) => instance.isAfter(new Date(0)), "boolean"],
  ["isValid()", (instance) => instance.isValid(), "boolean"],
  ["diff()", (instance) => instance.diff(), "number"],
  ["diff(that, unit, float)", (instance) => instance.diff(0, "month", true), "number"],
  ["diff(that, unit, options)", (instance) => instance.diff(0, "y", { exact: true }), "number"],
  ["format()", (instance) => instance.format(), "string"],
  ["format(template)", (instance) => instance.format("dddd, MMMM Do YYYY [at] h A Z"), "string"],
  ["locale()", (instance) => instance.locale(), "string"],
  ["locale(preset)", (instance) => instance.locale("de"), "ante"],
  ["tz()", (instance) => instance.tz(), "string"],
  ["tz(zone)", (instance) => instance.tz("Asia/Kathmandu"), "ante"],
  ["tz(zone, keepLocalTime)", (instance) => instance.tz("Europe/Berlin", true), "ante"],
  ["utc()", (instance) => instance.utc(), "ante"],
  ["utc(keepLocalTime)", (instance) => instance.utc(true), "ante"],
  ["local()", (instance) => instance.local(), "ante"],
  ["daysInMonth()", (instance) => instance.daysInMonth(), "number"],
  ["utcOffset()", (instance) => instance.utcOffset(), "number"],
  ["unix()", (instance) => instance.unix(), "number"],
  ["toDate()", (instance) => instance.toDate(), "Date"],
  ["toTemporal()", (instance) => instance.toTemporal(), "ZonedDateTime"],
  ["toInstant()", (instance) => instance.toInstant(), "Instant"],
  ["toPlainDate()", (instance) => instance.toPlainDate(), "PlainDate"],
  ["toJSON()", (instance) => instance.toJSON(), "string"],
  ["toISOString()", (instance) => instance.toISOString(), "string"],
  ["toString()", (instance) => instance.toString(), "string"],
  ["toUTCString()", (instance) => instance.toUTCString(), "string"],
  ["valueOf()", (instance) => instance.valueOf(), "number"],
];

/**
 * Everything observable about an instance: its state, its unit fields and its outputs.
 */
const snapshot = (instance: ante.Ante) => ({
  state: [instance.$epoch, instance.$zone, instance.$locale, instance.$valid],
  fields: [
    instance.y,
    instance.M,
    instance.D,
    instance.d,
    instance.h,
    instance.m,
    instance.s,
    instance.ms,
    instance.w,
    instance.q,
  ],
  output: [instance.format(), instance.valueOf(), instance.toJSON(), instance.utcOffset()],
});

/**
 * Instances in UTC, in a time zone with an unusual offset and locale, and in the system's time
 * zone.
 */
const instances = () => [
  ante("2024-01-31 10:20:30.040", { utc: true }),
  ante.tz("2024-05-15 10:20:30.040", "Asia/Kathmandu").locale("fr"),
  ante(new Date(2024, 1, 29, 23, 59, 59, 999)),
];

describe("API surface", () => {
  it("should expose the factory's statics", () => {
    for (const name of ["isAnte", "unix", "tz", "locale", "extend", "plug"] as const) {
      expect(ante[name]).toBeTypeOf("function");
    }
    expect(Object.keys(ante).toSorted()).toEqual([
      "$",
      "Ls",
      "en",
      "extend",
      "isAnte",
      "locale",
      "locales",
      "plug",
      "tz",
      "unix",
    ]);
    expect(ante.Ls).toBe(ante.locales);
    expect(ante.locales["en"]).toBe(ante.en);
    expect(ante.$.parse).toBeTypeOf("function");
    expect(ante.$.cascade).toBeTypeOf("function");
    expect(ante.$.zone).toBeTypeOf("function");
    expect(ante.$.format).toBe("YYYY-MM-DDTHH:mm:ssZ");
  });

  it("should have every method on the prototype", () => {
    expect(Reflect.ownKeys(Ante.prototype).map(String).toSorted()).toEqual([
      "$Temporal",
      "$isAnteClass",
      "$valid",
      "D",
      "M",
      "Symbol(nodejs.util.inspect.custom)",
      "add",
      "clone",
      "constructor",
      "d",
      "date",
      "day",
      "daysInMonth",
      "diff",
      "endOf",
      "format",
      "get",
      "h",
      "hour",
      "isAfter",
      "isBefore",
      "isSame",
      "isSameOrAfter",
      "isSameOrBefore",
      "isValid",
      "local",
      "locale",
      "m",
      "millisecond",
      "minute",
      "month",
      "ms",
      "q",
      "quarter",
      "s",
      "second",
      "set",
      "startOf",
      "subtract",
      "toDate",
      "toISOString",
      "toInstant",
      "toJSON",
      "toPlainDate",
      "toString",
      "toTemporal",
      "toUTCString",
      "tz",
      "unix",
      "utc",
      "utcOffset",
      "valueOf",
      "w",
      "week",
      "y",
      "year",
    ]);
  });

  it("should keep the state in own fields, and nothing else enumerable", () => {
    const instance = ante(0, { utc: true });

    expect(Object.keys(instance)).toEqual(["$epoch", "$zone", "$locale", "$zoned", "$cache"]);
    expect(Object.getPrototypeOf(instance)).toBe(Ante.prototype);
    expect(instance).toBeInstanceOf(Ante);
    expect(Ante.create(0, "UTC")).toBeInstanceOf(Ante);
  });

  it.each(calls)("should return the right kind of value from %s", (_, call, kind) => {
    for (const instance of instances()) {
      expect(kindOf(call(instance))).toBe(kind);
    }
  });

  it("should return the right kind of value from the factory", () => {
    expect(ante()).toBeInstanceOf(Ante);
    expect(ante(0, "x")).toBeInstanceOf(Ante);
    expect(ante(0, { utc: true })).toBeInstanceOf(Ante);
    expect(ante("2024", "YYYY", "fr")).toBeInstanceOf(Ante);
    expect(ante.unix(0)).toBeInstanceOf(Ante);
    expect(ante.tz(0, "UTC")).toBeInstanceOf(Ante);
    expect(ante.tz("2024", "YYYY", "UTC")).toBeInstanceOf(Ante);
    expect(new Ante({ parsable: 0 })).toBeInstanceOf(Ante);
    expect(ante.locale()).toBeTypeOf("string");
    expect(ante.isAnte(ante())).toBe(true);
  });
});

describe("Immutability", () => {
  it.each(calls)("should not change the instance when calling %s", (_, call) => {
    for (const instance of [...instances(), ante(null), ante.tz(null, "Asia/Tokyo")]) {
      const before = snapshot(instance);
      const global = ante.locale();

      try {
        call(instance);
      } catch {
        // NOTE: Invalid instances throw from the Temporal conversions and `toISOString`.
      }

      expect(snapshot(instance)).toEqual(before);
      expect(ante.locale()).toBe(global);
    }
  });

  it("should return new instances rather than the instance itself", () => {
    for (const instance of instances()) {
      for (const [, call] of calls.filter(([, , kind]) => kind === "ante")) {
        expect(call(instance)).not.toBe(instance);
      }
    }
  });

  it("should not change the parsables", () => {
    const date = new Date(2024, 4, 15);
    const zoned = Temporal.ZonedDateTime.from("2024-05-15T10:20[Asia/Tokyo]");
    const source = ante(date);

    ante(date).year(2000);
    ante(zoned).add(1, "day");
    ante(source).locale("fr").utc();

    expect(+date).toBe(+new Date(2024, 4, 15));
    expect(zoned.toString()).toBe("2024-05-15T10:20:00+09:00[Asia/Tokyo]");
    expect([source.$epoch, source.$zone, source.$locale]).toEqual([+date, undefined, "en"]);
  });

  it("should not share the date returned by toDate", () => {
    const instance = ante(0, { utc: true });

    instance.toDate().setFullYear(2000);

    expect(instance.valueOf()).toBe(0);
    expect(instance.toDate()).not.toBe(instance.toDate());
  });
});

describe("isAnte", () => {
  it("should be true for instances", () => {
    for (const value of [
      ante(),
      ante(null),
      ante(0).clone(),
      Ante.create(0, "UTC"),
      new Ante({ parsable: 0 }),
      ante.tz(0, "Asia/Tokyo"),
    ]) {
      expect(ante.isAnte(value)).toBe(true);
    }
  });

  it("should be false for everything else, the same as Day.js's isDayjs", () => {
    for (const value of [
      undefined,
      null,
      0,
      Number.NaN,
      "2024-05-15",
      true,
      {},
      [],
      Object.create(null),
      new Date(),
      moment(),
      Temporal.Now.zonedDateTimeISO(),
      Temporal.Now.instant(),
      () => ante(),
      Ante,
      ante,
    ]) {
      expect(ante.isAnte(value)).toBe(false);
      expect(dayjs.isDayjs(value)).toBe(false);
    }
    expect(ante.isAnte(dayjs())).toBe(false);
    expect(dayjs.isDayjs(ante())).toBe(false);
  });
});

describe("Serialization", () => {
  const value = "2024-05-15T10:20:30.040Z";

  it("should serialize to JSON the same as Day.js", () => {
    expect(JSON.stringify({ at: ante(value) })).toBe(JSON.stringify({ at: dayjs(value) }));
    expect(JSON.stringify({ at: ante(value) })).toBe('{"at":"2024-05-15T10:20:30.040Z"}');
    expect(JSON.stringify([ante.tz(value, "Asia/Tokyo")])).toBe('["2024-05-15T10:20:30.040Z"]');
    expect(JSON.stringify({ at: ante(null) })).toBe(JSON.stringify({ at: dayjs(null) }));
    expect(JSON.stringify({ at: ante(null) })).toBe('{"at":null}');
  });

  it("should round trip through JSON", () => {
    for (const instance of instances()) {
      expect(+ante(JSON.parse(JSON.stringify(instance)) as string)).toBe(+instance);
    }
  });

  it("should coerce to a number by valueOf, the same as Day.js", () => {
    const instance = ante(value);
    const expected = dayjs(value);

    expect(+instance).toBe(Date.parse(value));
    expect(Number(instance)).toBe(+expected);
    expect(instance.valueOf()).toBe(expected.valueOf());
    // NOTE: Without `Symbol.toPrimitive`, `+` with a string reads `valueOf` (`Date` reads `toString`).
    expect(`${instance + ""}`).toBe(`${expected + ""}`);
    expect(instance + "").toBe(String(Date.parse(value)));
    expect((instance as unknown as number) + 1).toBe(Date.parse(value) + 1);
    expect((instance as unknown as number) - (ante(0) as unknown as number)).toBe(
      Date.parse(value)
    );
    expect(ante(0) < instance).toBe(true);
    expect(ante(0) > instance).toBe(false);
    expect(Number(ante(null))).toBeNaN();
  });

  it("should coerce to a string by toString", () => {
    const instance = ante(value);

    expect(`${instance}`).toBe(instance.toString());
    expect(String(instance)).toBe(instance.toString());
    expect(`${ante(null)}`).toBe("Invalid Date");
    // NOTE: Intentional, Day.js's `toString()` is the UTC string (antejs's `toUTCString()`).
    expect(`${dayjs(value)}`).toBe(instance.toUTCString());
  });

  it("should output the same strings as Day.js and Date", () => {
    for (const parsable of [value, 0, -1, 8.64e15, -8.64e15, "2024-02-29 23:59:59.999"]) {
      const instance = ante(parsable);
      const expected = dayjs(parsable);
      const date = new Date(+expected);

      expect(instance.valueOf()).toBe(expected.valueOf());
      expect(instance.toISOString()).toBe(expected.toISOString());
      expect(instance.toJSON()).toBe(expected.toJSON());
      expect(instance.toUTCString()).toBe(expected.toString());
      expect(instance.toUTCString()).toBe(date.toUTCString());
      // NOTE: Intentional, the local string the same as `Date` (in the system's time zone).
      expect(instance.toString()).toBe(date.toString());
      expect(instance.unix()).toBe(expected.unix());
      expect(instance.toDate()).toEqual(expected.toDate());
    }
  });

  it("should output strings in the instance's time zone", () => {
    const instance = ante.tz("2024-05-15 10:20:30.040", "Asia/Kathmandu");

    expect(instance.toString()).toBe("Wed May 15 2024 10:20:30 GMT+0545 (Nepal Time)");
    expect(instance.toUTCString()).toBe("Wed, 15 May 2024 04:35:30 GMT");
    expect(instance.toISOString()).toBe("2024-05-15T04:35:30.040Z");
    expect(instance.format()).toBe("2024-05-15T10:20:30+05:45");
    expect(instance.utc().format()).toBe("2024-05-15T04:35:30Z");
  });
});

/**
 * Invalid instances in several time zones, not in UTC (see the `utcOffset` bug below).
 */
const invalids = () => [
  ante(null),
  ante.tz("garbage", "Asia/Tokyo"),
  ante("2024-05-15", { zone: "Europe/Berlin" }).year(300_000),
];

describe("Invalid instances", () => {
  // NOTE: Invalid instances answer every method the same way, whatever their time zone.
  it.each(calls)("should answer %s consistently", (name, call, kind) => {
    // NOTE: `toISOString` throws the same as `Date`, `toJSON` is `null` (both the same as Day.js).
    const expected =
      { "toISOString()": "RangeError", "toJSON()": "null" }[name] ?? invalidAnswers[kind];

    for (const invalid of [...invalids(), ante(Number.NaN, { utc: true })]) {
      if (name === "utcOffset()" && invalid.$zone === "UTC") continue;

      expect(invalidAnswerOf(() => call(invalid))).toBe(expected);
    }
  });

  it("should answer the string methods the same as Day.js", () => {
    const expected = dayjs(null);

    for (const invalid of invalids()) {
      expect(invalid.format()).toBe(expected.format());
      expect(invalid.format("YYYY")).toBe("Invalid Date");
      expect(invalid.toString()).toBe("Invalid Date");
      expect(invalid.toUTCString()).toBe("Invalid Date");
      expect(invalid.toJSON()).toBe(expected.toJSON());
      expect(invalid.toJSON()).toBeNull();
      expect(() => invalid.toISOString()).toThrow(RangeError);
      expect(() => expected.toISOString()).toThrow(RangeError);
      expect(invalid.get()).toBe("Invalid Date");
      expect(invalid.locale()).toBe("en");
      expect(invalid.tz()).toBe(invalid.$zone ?? Temporal.Now.timeZoneId());
    }
  });

  it("should answer the numeric methods the same as Day.js", () => {
    const expected = dayjs(null);

    for (const invalid of invalids()) {
      expect(invalid.valueOf()).toBe(expected.valueOf());
      expect(invalid.unix()).toBe(expected.unix());
      expect(invalid.daysInMonth()).toBe(expected.daysInMonth());
      expect(invalid.utcOffset()).toBe(expected.utcOffset());
      expect(invalid.isValid()).toBe(expected.isValid());
      expect(invalid.isSame(invalid)).toBe(expected.isSame(expected));
      expect(invalid.isBefore(0)).toBe(expected.isBefore(0));
      expect(invalid.isAfter(0)).toBe(expected.isAfter(0));
      expect(invalid.diff(0, "ms")).toBe(expected.diff(0, "ms"));
      expect(ante(0).diff(invalid)).toBeNaN();
    }
  });

  // NOTE: Intentional, `utcOffset()` is `NaN` when invalid in every time zone, UTC included (Day.js's
  // `utc` plugin gives `0`, `dayjs.utc(null).utcOffset()`).
  it("should get a NaN offset in UTC when invalid", () => {
    expect(ante(null, { utc: true }).utcOffset()).toBeNaN();
    expect(ante(null).utc().utcOffset()).toBeNaN();
  });
});

describe("Extensions and plugins", () => {
  it("should install an extension once, with its config and the class", () => {
    const extension = vi.fn<ante.Extension<{ option: number }>>();

    ante.extend(extension, { option: 1 });
    ante.extend(extension, { option: 2 });

    expect(extension).toHaveBeenCalledTimes(1);
    expect(extension).toHaveBeenCalledWith({ option: 1 }, Ante);
  });

  it("should install a plugin once, with its config and the factory", () => {
    const plugin = vi.fn<ante.Plugin<string>>();

    ante.plug(plugin, "first");
    ante.plug(plugin, "second");

    expect(plugin).toHaveBeenCalledTimes(1);
    expect(plugin).toHaveBeenCalledWith("first", ante);
  });

  it("should install different functions separately", () => {
    const first = vi.fn<ante.Extension<undefined>>();
    const second = vi.fn<ante.Extension<undefined>>();

    ante.extend(first);
    ante.extend(second);
    ante.plug(first as unknown as ante.Plugin<undefined>);

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("should let an extension add methods to every instance", () => {
    const prototype = Ante.prototype as unknown as Record<string, unknown>;

    try {
      ante.extend((_, AnteClass) => {
        (AnteClass.prototype as unknown as Record<string, unknown>)["tomorrow"] = function (
          this: ante.Ante
        ) {
          return this.add(1, "day");
        };
      });

      const tomorrow = (
        ante("2024-05-15", { utc: true }) as unknown as { tomorrow(): ante.Ante }
      ).tomorrow();

      expect(tomorrow.format("YYYY-MM-DD")).toBe("2024-05-16");
    } finally {
      delete prototype["tomorrow"];
    }
  });
});

describe("Exports", () => {
  it("should export the factory and the class by name", () => {
    expect(Object.keys(module).toSorted()).toEqual(["Ante", "ante"]);
    expect(module.ante).toBe(ante);
    expect(module.Ante).toBe(Ante);
    expect(module.ante.isAnte(new module.Ante({ parsable: 0 }))).toBe(true);
  });
});

describe("Subpath exports", () => {
  it("should export the extension and plugin helpers", () => {
    const extension = vi.fn<(config: number, anteClass: unknown) => void>();
    const plugin = vi.fn<(config: number, factory: unknown) => void>();

    expect(defineExtension(extension)).toBe(extension);
    expect(definePlugin(plugin)).toBe(plugin);

    ante.extend(defineExtension(extension), 1);
    ante.plug(definePlugin(plugin), 2);

    expect(extension).toHaveBeenCalledWith(1, Ante);
    expect(plugin).toHaveBeenCalledWith(2, ante);
  });
});

import { yuga } from "@/index.js";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * `yuga(number)`, `yuga(Date)`, `yuga()`, `yuga.unix` and `isBefore(Date)` skip the config object
 * while the core's hooks are in place, they must still reach the hooks an extension installs.
 */
describe("creating from a number, a Date or nothing", () => {
  const { parse, zone } = yuga.$;

  afterEach(() => {
    yuga.$.parse = parse;
    yuga.$.zone = zone;
    delete yuga.$.zoneOf;
    yuga.tz.setDefault(undefined);
    vi.useRealTimers();
  });

  const creators: [string, () => yuga.Yuga][] = [
    ["a number", () => yuga(1.7e12)],
    ["a Date", () => yuga(new Date(1.7e12))],
    ["nothing", () => yuga()],
    ["unix seconds", () => yuga.unix(1.7e9)],
  ];

  it.each(creators)("%s is in the default time zone", (_, create) => {
    expect(create().utcOffset()).toBe(create().utcOffset());
    yuga.tz.setDefault("Asia/Tokyo");
    expect(create().utcOffset()).toBe(540);
    yuga.tz.setDefault("UTC");
    expect(create().utcOffset()).toBe(0);
  });

  it.each(creators)("%s goes through a wrapped yuga.$.parse", (_, create) => {
    yuga.$.parse = vi.fn<typeof parse>(() => 42);

    expect(create().valueOf()).toBe(42);
    expect(yuga.$.parse).toHaveBeenCalledTimes(1);
  });

  it.each(creators)("%s goes through a wrapped yuga.$.zone", (_, create) => {
    yuga.$.zone = vi.fn<typeof zone>(() => "Asia/Tokyo");

    expect(create().utcOffset()).toBe(540);
    expect(yuga.$.zone).toHaveBeenCalledTimes(1);
  });

  it.each(creators)("%s goes through a zoneOf hook", (_, create) => {
    yuga.$.zoneOf = vi.fn<typeof zone>(() => "Asia/Tokyo");

    expect(create().utcOffset()).toBe(540);
    expect(yuga.$.zoneOf).toHaveBeenCalledTimes(1);
  });

  it("compares with a Date through a wrapped yuga.$.parse", () => {
    const zero = yuga(0);

    yuga.$.parse = vi.fn<typeof parse>(() => 42);

    expect(zero.isBefore(new Date(1e12))).toBe(true);
    expect(zero.isAfter(new Date(1e12))).toBe(false);
    expect(zero.isSame(new Date(1e12))).toBe(false);
    expect(yuga.$.parse).toHaveBeenCalled();
  });

  it("keeps the epoch rules of the core", () => {
    expect(yuga(8.64e15 + 1).isValid()).toBe(false);
    expect(yuga(1.5).valueOf()).toBe(1);
    expect(yuga(new Date(NaN)).isValid()).toBe(false);
    expect(yuga.unix(NaN).isValid()).toBe(false);
    vi.useFakeTimers({ now: 1e12 });
    expect(yuga().valueOf()).toBe(1e12);
    expect(yuga(0).isBefore(new Date(1))).toBe(true);
  });
});

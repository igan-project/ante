import { yuga } from "@/index.js";
import { describe, expect, it } from "vitest";

// NOTE: The expected values are built with the `Date` setters, not by parsing: Day.js parses with
// `Date`, and WebKit's `Date` reads expanded negative years (`-000001`) as positive ones. Day.js's
// `negativeYear` plugin gives these same values where `Date` parses them (V8, Gecko).

/**
 * The epoch of a wall clock in UTC, `offset` minutes ahead of it.
 */
const utc = (year: number, month: number, day: number, h = 0, m = 0, s = 0, offset = 0): number => {
  const date = new Date(Date.UTC(2000, month, day, h, m, s));

  date.setUTCFullYear(year, month, day);

  return date.getTime() - offset * 6e4;
};

describe("negativeYear", () => {
  // NOTE: Like Day.js, a date alone is the UTC wall clock (the system's offset that far back is
  // time zone data, so local times are not compared).
  it.each([
    ["-002024-05-15", utc(-2024, 4, 15)],
    ["-000001-01-01", utc(-1, 0, 1)],
  ])("should parse %s", (input, epoch) => {
    expect(yuga(input).valueOf()).toBe(epoch);
    expect(yuga.utc(input).valueOf()).toBe(epoch);
  });

  it("should read the year", () => {
    expect(yuga.utc("-002024-05-15").year()).toBe(-2024);
    expect(yuga.utc("-002024-05-15T10:20:30Z").year()).toBe(-2024);
  });

  it("should format the year", () => {
    expect(yuga.utc("-002024-05-15").format("YYYY-MM-DD")).toBe("-2024-05-15");
  });

  it("should parse zones and offsets", () => {
    expect(yuga("-002024-05-15T10:20:30Z").valueOf()).toBe(utc(-2024, 4, 15, 10, 20, 30));
    expect(yuga("-002024-05-15T10:20:30+02:00").valueOf()).toBe(utc(-2024, 4, 15, 10, 20, 30, 120));
  });

  it("should parse normal years", () => {
    expect(yuga("2024-05-15").valueOf()).toBe(new Date(2024, 4, 15).getTime());
  });
});

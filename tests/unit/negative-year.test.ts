import { yuga } from "@/index.js";
import dayjs from "dayjs";
import negativeYear from "dayjs/plugin/negativeYear.js";
import utc from "dayjs/plugin/utc.js";
import { describe, expect, it } from "vitest";

dayjs.extend(utc);
dayjs.extend(negativeYear);

const inputs = [
  "-002024-05-15",
  "-000001-01-01",
  "-000100-06-15T10:20:30",
  "-002024-05-15T10:20:30.123",
  "-002024-05-15T10:20:30Z",
  "-002024-05-15T10:20:30+02:00",
];

describe("negativeYear", () => {
  it.each(inputs)("should parse %s like Day.js", (input) => {
    expect(yuga(input).valueOf()).toBe(dayjs(input).valueOf());
    expect(yuga(input).year()).toBe(dayjs(input).year());
    expect(yuga(input).format("YYYY-MM-DD")).toBe(dayjs(input).format("YYYY-MM-DD"));
  });

  it.each(inputs)("should parse %s in UTC like Day.js", (input) => {
    expect(yuga.utc(input).valueOf()).toBe(dayjs.utc(input).valueOf());
    expect(yuga.utc(input).year()).toBe(dayjs.utc(input).year());
  });

  it("should parse normal years", () => {
    expect(yuga("2024-05-15").valueOf()).toBe(dayjs("2024-05-15").valueOf());
  });
});

import { ante } from "@/index.js";
import { describe, expect, it } from "vitest";

// NOTE: Node.js only, excluded from the browser project (see `vitest.config.ts`).

/**
 * Node.js's `util.inspect` (what `console.log` prints), typed here since the project doesn't load
 * Node.js's types.
 */
const { inspect } = (
  globalThis as unknown as {
    process: { getBuiltinModule(id: "node:util"): { inspect(value: unknown): string } };
  }
).process.getBuiltinModule("node:util");

describe("Inspect", () => {
  it.each([
    [() => ante("2024-05-15 10:20:30.040"), "Ante<2024-05-15T10:20:30.040-04:00 America/New_York>"],
    [() => ante("2024-01-15 10:20"), "Ante<2024-01-15T10:20:00.000-05:00 America/New_York>"],
    [() => ante("2024-05-15 10:20", { utc: true }), "Ante<2024-05-15T10:20:00.000+00:00 UTC>"],
    [
      () => ante.tz("2024-05-15 10:20", "Asia/Kathmandu"),
      "Ante<2024-05-15T10:20:00.000+05:45 Asia/Kathmandu>",
    ],
    [
      () => ante.tz("2024-05-15 10:20", "Pacific/Chatham"),
      "Ante<2024-05-15T10:20:00.000+12:45 Pacific/Chatham>",
    ],
    [
      () => ante.tz("2024-05-15 10:20", "America/St_Johns"),
      "Ante<2024-05-15T10:20:00.000-02:30 America/St_Johns>",
    ],
    [() => ante.tz("2024-05-15 10:20", "+05:30"), "Ante<2024-05-15T10:20:00.000+05:30 +05:30>"],
    [() => ante("0050-01-01", { utc: true }), "Ante<0050-01-01T00:00:00.000+00:00 UTC>"],
    [() => ante(null), "Ante<Invalid Date America/New_York>"],
    [() => ante.tz(null, "Europe/Berlin"), "Ante<Invalid Date Europe/Berlin>"],
  ])("should inspect %s as %s", (create, expected) => {
    expect(inspect(create())).toBe(expected);
  });

  it("should inspect in English whatever the locale", () => {
    expect(inspect(ante("2024-05-15 10:20").locale("ar"))).toBe(
      "Ante<2024-05-15T10:20:00.000-04:00 America/New_York>"
    );
  });

  it("should inspect nested instances", () => {
    expect(inspect({ at: ante("2024-05-15 10:20", { utc: true }) })).toBe(
      "{ at: Ante<2024-05-15T10:20:00.000+00:00 UTC> }"
    );
    expect(inspect([ante(null)])).toBe("[ Ante<Invalid Date America/New_York> ]");
  });
});

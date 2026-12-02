import * as module from "@igan/ante";
import { Ante, ante } from "@igan/ante";
import { defineExtension } from "@igan/ante/extension";
import { definePlugin } from "@igan/ante/plugin";
import { inspect } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { describeSanity } from "../shared/sanity.js";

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

describeSanity(module);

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

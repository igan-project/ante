import { yuga } from "@/index.js";
import { defineExtension } from "@/extension/index.js";
import { definePlugin } from "@/plugin/index.js";
import { describe, expect, it } from "vitest";

describe("defineExtension and definePlugin", () => {
  it("return what they are given", () => {
    const extension = defineExtension<undefined>(() => {});
    const plugin = definePlugin<undefined>(() => {});

    expect(defineExtension(extension)).toBe(extension);
    expect(definePlugin(plugin)).toBe(plugin);
  });

  it("are installed with the config", () => {
    const configs: string[] = [];
    const extension = defineExtension<string>((config) => void configs.push(config));
    const plugin = definePlugin<string>((config, factory) => {
      configs.push(config);
      expect(factory).toBe(yuga);
    });

    yuga.extend(extension, "extension");
    yuga.plug(plugin, "plugin");

    expect(configs).toEqual(["extension", "plugin"]);
  });
});

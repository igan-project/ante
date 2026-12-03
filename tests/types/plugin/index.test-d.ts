import { test } from "vitest";
import { yuga } from "yugajs";
import { definePlugin } from "yugajs/plugin";

type Config = { prefix: string };

const configured = definePlugin<Config>((config, factory) => {
  const prefix: string = config.prefix;
  const now: yuga.Yuga = factory();

  void prefix;
  void now;
});
const plain = definePlugin<undefined>((_, factory) => {
  const now: yuga.Yuga = factory();

  void now;
});
const typed: yuga.Plugin<Config> = configured;

yuga.plug(configured, { prefix: "!" });
yuga.plug(plain);
yuga.plug(typed, { prefix: "?" });

// @ts-expect-error the config is required
yuga.plug(configured);
// @ts-expect-error the config has to match
yuga.plug(configured, { prefix: 1 });
// @ts-expect-error there is no config to give
yuga.plug(plain, { prefix: "!" });

test("plugin/index types", () => {});

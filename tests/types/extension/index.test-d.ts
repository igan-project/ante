import { test } from "vitest";
import { yuga } from "yugajs";
import { defineExtension } from "yugajs/extension";

type Config = { suffix: string };

const configured = defineExtension<Config>((config, Yuga) => {
  const suffix: string = config.suffix;
  const proto: yuga.Yuga = Yuga.prototype;

  void suffix;
  void proto;
});
const plain = defineExtension<undefined>((_, Yuga) => {
  const proto: yuga.Yuga = Yuga.prototype;

  void proto;
});
const typed: yuga.Extension<Config> = configured;

yuga.extend(configured, { suffix: "!" });
yuga.extend(plain);
yuga.extend(typed, { suffix: "?" });

// @ts-expect-error the config is required
yuga.extend(configured);
// @ts-expect-error the config has to match
yuga.extend(configured, { suffix: 1 });
// @ts-expect-error there is no config to give
yuga.extend(plain, { suffix: "!" });

test("extension/index types", () => {});

import { customParseFormat } from "@/extension/custom-parse-format/index.js";
import { yuga } from "@/index.js";
import { afterEach, describe } from "vitest";
import { defineDstSuite } from "./dst-checks.js";

yuga.extend(customParseFormat);

// NOTE: Node.js only, excluded from the browser project (see `vitest.config.ts`): browsers can't
// change their time zone at runtime. The same checks as `dst.test.ts`, through `Date`.

const { env } = (globalThis as unknown as { process: { env: Record<string, string | undefined> } })
  .process;
const zone = env["TZ"];

describe("DST in the system's time zone", () => {
  afterEach(() => {
    if (zone === undefined) delete env["TZ"];
    else env["TZ"] = zone;
  });

  defineDstSuite(
    {
      of: (epoch) => yuga(epoch),
      parse: (text, _zone, format) => (format ? yuga(text, format) : yuga(text)),
      back: (instance) => instance.utc().local(),
    },
    (name) => {
      env["TZ"] = name;
    }
  );
});

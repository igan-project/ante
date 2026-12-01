import * as module from "@/index.js";
import { ante } from "@/index.js";
import { describe, expect, it } from "vitest";
import { describeSanity } from "../shared/sanity.js";

describe("Sanity", () => {
  it("Should be an ante", () => expect(ante.isAnte(ante())).toBeTruthy());
});

describeSanity(module);

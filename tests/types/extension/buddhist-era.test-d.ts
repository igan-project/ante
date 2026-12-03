import { test } from "vitest";
import { yuga } from "yugajs";
import { buddhistEra } from "yugajs/extension/buddhist-era";

yuga.extend(buddhistEra);

export const formatted: string = yuga().format("BB BBBB");

test("extension/buddhist-era types", () => {});

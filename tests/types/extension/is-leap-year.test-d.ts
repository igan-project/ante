import { test } from "vitest";
import { yuga } from "yugajs";
import { isLeapYear } from "yugajs/extension/is-leap-year";

yuga.extend(isLeapYear);

export const leap: boolean = yuga().isLeapYear();

test("extension/is-leap-year types", () => {});

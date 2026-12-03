import { test } from "vitest";
import { yuga } from "yugajs";
import { dayOfYear } from "yugajs/extension/day-of-year";

yuga.extend(dayOfYear);

export const day: number = yuga().dayOfYear();
export const set: yuga.Yuga = yuga().dayOfYear(100);

test("extension/day-of-year types", () => {});

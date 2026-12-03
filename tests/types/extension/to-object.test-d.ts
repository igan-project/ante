import { test } from "vitest";
import { yuga } from "yugajs";
import { toObject } from "yugajs/extension/to-object";

yuga.extend(toObject);

const { years, months, date, hours, minutes, seconds, milliseconds } = yuga().toObject();

export const parts: number[] = [years, months, date, hours, minutes, seconds, milliseconds];

test("extension/to-object types", () => {});

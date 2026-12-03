import { test } from "vitest";
import { yuga } from "yugajs";
import { isToday } from "yugajs/extension/is-today";

yuga.extend(isToday);

export const days: boolean[] = [yuga().isToday(), yuga().isTomorrow(), yuga().isYesterday()];

test("extension/is-today types", () => {});

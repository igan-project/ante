import { yuga } from "@/index.js";

/**
 * Wall-clock values in a time zone other than the system's.
 */
export const zoned = (wall: string, zone: string): yuga.Yuga =>
  yuga(Temporal.PlainDateTime.from(wall).toZonedDateTime(zone));

/**
 * The `Temporal` cache of an instance, `undefined` until it's built.
 */
export const temporalCache = (instance: yuga.Yuga): unknown =>
  (instance as unknown as { $d: unknown }).$d;

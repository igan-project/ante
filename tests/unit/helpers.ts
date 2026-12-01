import { ante } from "@/index.js";

/**
 * A seeded pseudo-random generator (mulberry32), the property checks are deterministic.
 */
export const random =
  (seed: number): (() => number) =>
  () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

/**
 * Epoch milliseconds between 1971 and 2037, half of them on the edges of months and DST (the last
 * days of a month and the hours 00:00-03:59).
 */
export const samples = (seed: number, count: number): number[] => {
  const next = random(seed);
  const int = (max: number) => Math.floor(next() * max);

  return Array.from({ length: count }, (_, index) =>
    index % 2
      ? new Date(
          1971 + int(66),
          int(12),
          28 + int(4),
          int(4),
          int(60),
          int(60),
          int(1000)
        ).getTime()
      : Math.floor(31536e6 + next() * 2e12)
  );
};

/**
 * Wall-clock values in a time zone other than the system's.
 */
export const zoned = (wall: string, zone: string): ante.Ante =>
  ante(Temporal.PlainDateTime.from(wall).toZonedDateTime(zone));

/**
 * The `Temporal` cache of an instance, `undefined` until it's built.
 */
export const temporalCache = (instance: ante.Ante): unknown =>
  (instance as unknown as { $zoned: unknown }).$zoned;

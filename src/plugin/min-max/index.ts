import type { yuga as yugaType } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    export interface Factory {
      /**
       * The earliest of the instances (or parsables), the same object that was passed in (the first
       * one on ties). `null` with no input, and an invalid instance as soon as one input is
       * invalid.
       *
       * NOTE: Parsables are a yugajs addition, Day.js's `minMax` throws on non-instances.
       */
      min(...instances: yugaType.Parsable[]): yugaType.Yuga | null;
      min(instances: yugaType.Parsable[]): yugaType.Yuga | null;

      /**
       * The latest of the instances (or parsables), the same object that was passed in (the first
       * one on ties). `null` with no input, and an invalid instance as soon as one input is
       * invalid.
       */
      max(...instances: yugaType.Parsable[]): yugaType.Yuga | null;
      max(instances: yugaType.Parsable[]): yugaType.Yuga | null;

      /**
       * The middle instance by time, the same object that was passed in. With an even count it's
       * the earlier of the two middle ones (so it's always one of the inputs), and the first one on
       * ties. `null` with no input, and an invalid instance as soon as one input is invalid.
       */
      median(...instances: yugaType.Parsable[]): yugaType.Yuga | null;
      median(instances: yugaType.Parsable[]): yugaType.Yuga | null;
    }
  }
}

/**
 * Min / max / median of instances, Day.js's `minMax` plugin plus `median`.
 */
export const minMax: yugaType.Plugin<undefined> = (_, yuga) => {
  /**
   * Resolves the arguments (spread or a single array) into instances and picks one, `null` when
   * there are none. Like Day.js, the last invalid instance wins over everything else.
   */
  const pick = (
    args: unknown[],
    choose: (instances: yugaType.Yuga[]) => yugaType.Yuga
  ): yugaType.Yuga | null => {
    const list = <yugaType.Parsable[]>(
      (args.length === 1 && Array.isArray(args[0]) ? args[0] : args)
    );

    if (!list.length) {
      return null;
    }

    const instances = list.map((item) => (yuga.isYuga(item) ? item : yuga(item)));

    return instances.findLast((instance) => !instance.isValid()) ?? choose(instances);
  };

  // NOTE: Strict comparisons keep the first one on ties.
  yuga.min = (...args: unknown[]) =>
    pick(args, (instances) => instances.reduce((a, b) => (b.valueOf() < a.valueOf() ? b : a)));

  yuga.max = (...args: unknown[]) =>
    pick(args, (instances) => instances.reduce((a, b) => (b.valueOf() > a.valueOf() ? b : a)));

  // NOTE: `toSorted` is stable, so ties keep their order.
  yuga.median = (...args: unknown[]) =>
    pick(
      args,
      (instances) =>
        instances.toSorted((a, b) => a.valueOf() - b.valueOf())[(instances.length - 1) >> 1]!
    );
};

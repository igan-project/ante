import type { yuga as core } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    interface Yuga {
      /**
       * `[year, month, date, hour, minute, second, millisecond]` in the instance's time zone, the
       * month is 0-based (Day.js's `toArray` plugin).
       */
      toArray(): [number, number, number, number, number, number, number];
    }
  }
}

/**
 * Adds `toArray()`. `yugajs/extension/to-array`.
 */
export const toArray: core.Extension<undefined> = (_, Yuga) => {
  Yuga.prototype.toArray = function (this: core.Yuga) {
    return [this.y, this.M, this.D, this.h, this.m, this.s, this.ms];
  };
};

import type { yuga as core } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    interface Yuga {
      /**
       * Checks if the instance's year (in its time zone) is a leap year (Day.js's `isLeapYear`
       * plugin). `false` when invalid.
       */
      isLeapYear(): boolean;
    }
  }
}

/**
 * Adds `isLeapYear()`. `yugajs/extension/is-leap-year`.
 */
export const isLeapYear: core.Extension<undefined> = (_, Yuga) => {
  Yuga.prototype.isLeapYear = function (this: core.Yuga): boolean {
    const { y } = this;

    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  };
};

import { yuga } from "yugajs";
import { defineExtension } from "yugajs/extension";

declare module "yugajs" {
  export namespace yuga {
    export interface Yuga {
      /**
       * Checks if the instance is today, in its time zone (Day.js's `isToday` plugin).
       *
       * NOTE: Day.js compares with the system's time zone, yugajs with the instance's, the same as
       * `isSame(…, "day")`. It's `false` when invalid.
       */
      isToday(): boolean;

      /**
       * Checks if the instance is tomorrow, in its time zone (Day.js's `isTomorrow` plugin).
       */
      isTomorrow(): boolean;

      /**
       * Checks if the instance is yesterday, in its time zone (Day.js's `isYesterday` plugin).
       */
      isYesterday(): boolean;
    }
  }
}

/**
 * Whether an instance is on the day `offset` days from today in its own time zone.
 */
const isDayFromToday = (that: yuga.Yuga, offset: number): boolean =>
  // NOTE: "Now" is in the instance's time zone and locale, and the days are added there, so a DST
  // day (23 or 25 hours) still moves by one calendar day.
  that.isSame(yuga().tz(that.tz()).locale(that.locale()).add(offset, "day"), "day");

/**
 * Adds `isToday()`, `isTomorrow()` and `isYesterday()`.
 */
const isToday: yuga.Extension<void> = defineExtension<void>((_, yugaClass) => {
  Object.assign(yugaClass.prototype, {
    isToday(this: yuga.Yuga) {
      return isDayFromToday(this, 0);
    },
    isTomorrow(this: yuga.Yuga) {
      return isDayFromToday(this, 1);
    },
    isYesterday(this: yuga.Yuga) {
      return isDayFromToday(this, -1);
    },
  });
});

export default isToday;

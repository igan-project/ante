import { Yuga, type yuga as yugaType, yuga } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    interface ExpandableParsable {
      /**
       * A wall-clock date and time, read in the instance's time zone.
       *
       * Available with `yugajs/extension/plain-date-support`.
       */
      plainDateTime: Temporal.PlainDateTime;
      /**
       * A wall-clock date at midnight, read in the instance's time zone.
       *
       * Available with `yugajs/extension/plain-date-support`.
       */
      plainDate: Temporal.PlainDate;
    }
  }
}

/**
 * The epoch milliseconds of a plain date (at midnight) or date and time in a time zone (`undefined`
 * is the system's), read the same as core reads a wall clock: an earlier or later time where it is
 * skipped or repeated, the same as `Date`.
 *
 * NOTE: perf, `toZonedDateTime` is several times slower than `Date` and core's cached offsets. The
 * `set…FullYear` methods keep years 0-99 (the constructor and `Date.UTC` read them as 19xx), the
 * same as core.
 */
const parse = ({ parsable }: yugaType.Config, timeZone: string | undefined): number => {
  // NOTE: The fields of other calendars (Hebrew, …) aren't the ISO wall clock.
  const {
    year,
    month,
    day,
    hour = 0,
    minute = 0,
    second = 0,
    millisecond = 0,
  } = <Temporal.PlainDateTime>(
    ((<Temporal.PlainDateTime>parsable).calendarId === "iso8601"
      ? parsable
      : (<Temporal.PlainDateTime>parsable).withCalendar("iso8601"))
  );
  const date = new Date(0);

  if (!timeZone) {
    // NOTE: perf, the constructor is about twice as fast as the two setters.
    if (year < 0 || year > 99) {
      return new Date(year, month - 1, day, hour, minute, second, millisecond).getTime();
    }

    date.setFullYear(year, month - 1, day);

    return date.setHours(hour, minute, second, millisecond);
  }

  date.setUTCFullYear(year, month - 1, day);

  const epoch = date.setUTCHours(hour, minute, second, millisecond);

  // NOTE: Other time zones move the wall clock from UTC, keeping it.
  return timeZone === "UTC" ? epoch : Yuga.create(epoch, "UTC").tz(timeZone, true).valueOf();
};

/**
 * Adds `Temporal.PlainDate` and `Temporal.PlainDateTime` parsables, read in the instance's time
 * zone (any calendar). Without it they are invalid. `Temporal.ZonedDateTime` and `Temporal.Instant`
 * are read by core.
 */
export const plainDateSupport: yugaType.Extension<void> = () => {
  yuga.$.handlers.set(Temporal.PlainDateTime, { parse });
  yuga.$.handlers.set(Temporal.PlainDate, { parse });
};

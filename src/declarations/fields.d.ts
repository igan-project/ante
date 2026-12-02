import "yugajs";

declare module "yugajs" {
  export namespace yuga {
    export namespace Fields {
      /**
       * The marker of the class, made to check if a type provided is an instance of Yuga.
       *
       * @constant true
       */
      export type Marker = "$isYugaClass";

      /*
       * A boolean that marks the Yuga class and valid (not "Invalid Date").
       */
      export type Valid = "$valid";

      /**
       * Milliseconds since the Unix Epoch, `NaN` when invalid (`yuga(null)`, "Invalid Date").
       */
      export type Epoch = "$epoch";

      /**
       * The IANA time zone, `undefined` is the system's (followed the same as `Date` does).
       */
      export type Zone = "$zone";

      /**
       * The name of the locale (`"en"`), the global locale when the instance was created.
       */
      export type Locale = "$locale";

      /**
       * The zoned date time of `$epoch` in `$zone`, `null` when invalid. Built on first access and
       * cached.
       */
      export type Temporal = "$Temporal";

      export type Values = Record<Unit.Short, number>;

      export type Mutators = Record<Unit.Long, (value: number) => Yuga>;

      export type Accessors = Record<Unit.Long, () => number>;
    }

    // NOTE: `D` (date) references the month date, while `d` (day) references the weekday (0 is
    // Sunday). `M` is 0-indexed. All of them are `NaN` when invalid.
    export interface Fields extends Readonly<
      Record<Fields.Marker, true> &
        Record<Fields.Epoch, number> &
        Record<Fields.Zone, string | undefined> &
        Record<Fields.Locale, string> &
        Record<Fields.Temporal, globalThis.Temporal.ZonedDateTime | null> &
        Record<Fields.Valid, boolean> &
        Fields.Values &
        Fields.Mutators &
        Fields.Accessors
    > {}

    export interface Yuga extends Fields {}
  }
}

import { Yuga, type yuga as yugaType } from "yugajs";
import { relativeWords } from "yugajs/extension/relative-time";

declare module "yugajs" {
  export namespace yuga {
    /**
     * The parts of a duration by unit (`{ hours: 1, minutes: 30 }`), any spelling of a unit
     * (`hours`, `hour`, `h`) the same as Day.js.
     */
    export type DurationObject = {
      [K in yugaType.Unit.Short | yugaType.Unit.Long | yugaType.Unit.Plural]?: number;
    };

    /**
     * What `yuga.duration` and `duration.add` take: a number (of milliseconds, or of a unit), an
     * object, an ISO 8601 string (`"P1DT2H"`), a `Temporal.Duration` or another duration.
     */
    export type DurationInput = number | string | DurationObject | Temporal.Duration | Duration;

    export interface Factory {
      /**
       * A duration of a number of a unit (milliseconds by default), an object, an ISO 8601 string,
       * a `Temporal.Duration` or another duration, Day.js's `duration` plugin.
       *
       * A number is balanced into parts (`duration(90, "minutes")` is 1 hour 30 minutes), an object
       * or string keeps its parts as given (`duration({ minutes: 90 }).minutes()` is 90).
       *
       * NOTE: Passing a duration is a yugajs addition (Day.js gives `NaN`).
       *
       * @example
       *   yuga.duration({ hours: 1, minutes: 30 }).asMinutes(); // 90
       */
      duration(value?: DurationInput, unit?: yugaType.Unit): Duration;

      /**
       * Whether a value is a duration.
       */
      isDuration(value: unknown): value is Duration;
    }

    export interface Yuga {
      /**
       * Adds a duration: years and months, then weeks and days, then the time, the same as adding
       * each part.
       *
       * NOTE: Day.js drops a duration's weeks, yugajs adds them.
       */
      // NOTE: `number | Duration` rather than a second overload, the class's own `add` takes a number
      // (parameters of methods are bivariant) and would stop being assignable to this interface.
      add(duration: number | Duration): yugaType.Yuga;
      /**
       * Subtracts a duration, `add` with every part negated.
       */
      subtract(duration: number | Duration): yugaType.Yuga;
    }

    /**
     * An amount of time, immutable. Lengths are fixed (a week is 7 days, a year 365 days and a
     * month 365 / 12 days), the same as Day.js.
     */
    export interface Duration {
      /**
       * A part of the duration: `milliseconds` is the total modulo 1000, `weeks` the total divided
       * by 7 days (truncated), others are the part (balanced for a number, as given for an
       * object).
       */
      get(unit: yugaType.Unit): number;
      milliseconds(): number;
      seconds(): number;
      minutes(): number;
      hours(): number;
      days(): number;
      weeks(): number;
      months(): number;
      years(): number;

      /**
       * The whole duration in a unit (`duration(90, "minutes").as("hours")` is 1.5).
       */
      as(unit: yugaType.Unit): number;
      asMilliseconds(): number;
      asSeconds(): number;
      asMinutes(): number;
      asHours(): number;
      asDays(): number;
      asWeeks(): number;
      asMonths(): number;
      asYears(): number;
      /**
       * The milliseconds, so durations compare and subtract.
       */
      valueOf(): number;

      /**
       * A new duration with a value added (a number of the unit, an object, a string or a
       * duration), balanced like a number.
       */
      add(value: DurationInput, unit?: yugaType.Unit): Duration;
      subtract(value: DurationInput, unit?: yugaType.Unit): Duration;

      /**
       * The duration with tokens `Y YY YYYY M MM D DD H HH m mm s ss SSS` and `[escaped text]`,
       * `"YYYY-MM-DDTHH:mm:ss"` by default.
       *
       * NOTE: A part the duration doesn't have is `0` (Day.js prints "undefined").
       */
      format(template?: string): string;
      /**
       * ISO 8601 (`"P1DT2H"`), weeks become days, `"P0D"` when empty.
       */
      toISOString(): string;
      toJSON(): string;
      /**
       * The duration in words (`"2 hours"`, `"in 2 hours"`), Day.js's `humanize` with the
       * thresholds of `relativeTime`.
       *
       * NOTE: Months and years use the fixed lengths, Day.js measures them from today.
       *
       * @param withSuffix - Add the "in" / "ago" (`"in 2 hours"`, `"2 hours ago"` when negative).
       */
      humanize(withSuffix?: boolean): string;
      /**
       * The locale name of the duration (`humanize` uses it), the global locale when it was
       * created.
       */
      locale(): string;
      locale(preset: string | yugaType.Locale): Duration;
      clone(): Duration;
      /**
       * A `Temporal.Duration` with the same parts. A number's balanced parts are all of the same
       * sign.
       *
       * NOTE: Temporal needs whole years, months, weeks and days (a `RangeError` otherwise, as it
       * is for parts of different signs, an invalid duration is empty); fractions of hours, minutes
       * and seconds go to the smaller parts.
       */
      toTemporal(): Temporal.Duration;
    }
  }
}

const day = 864e5;
const lengths: Record<string, number> = {
  year: day * 365,
  month: (day * 365) / 12,
  week: day * 7,
  day,
  hour: 36e5,
  minute: 6e4,
  second: 1e3,
  millisecond: 1,
};
const short: Record<string, string> = {
  M: "month",
  y: "year",
  w: "week",
  d: "day",
  h: "hour",
  m: "minute",
  s: "second",
  ms: "millisecond",
};
// NOTE: The same as Day.js's pattern, `P1Y2M3W4DT5H6M7S` with decimals and signs.
const isoPattern =
  /^(-|\+)?P(?:([-+]?[0-9,.]*)Y)?(?:([-+]?[0-9,.]*)M)?(?:([-+]?[0-9,.]*)W)?(?:([-+]?[0-9,.]*)D)?(?:T(?:([-+]?[0-9,.]*)H)?(?:([-+]?[0-9,.]*)M)?(?:([-+]?[0-9,.]*)S)?)?$/;
const formatPattern = /\[([^\]]+)]|YYYY|YY|Y|M{1,2}|D{1,2}|H{1,2}|m{1,2}|s{1,2}|SSS/g;
// NOTE: The parts of an ISO string in order (the regex's groups).
const isoParts = ["year", "month", "week", "day", "hour", "minute", "second"];
const balanced = ["year", "month", "day", "hour", "minute", "second"];
// NOTE: The part and the width of each format token.
const tokens: Record<string, [string, number]> = {
  Y: ["year", 0],
  YY: ["year", 2],
  YYYY: ["year", 4],
  M: ["month", 0],
  MM: ["month", 2],
  D: ["day", 0],
  DD: ["day", 2],
  H: ["hour", 0],
  HH: ["hour", 2],
  m: ["minute", 0],
  mm: ["minute", 2],
  s: ["second", 0],
  ss: ["second", 2],
  SSS: ["millisecond", 3],
};

// NOTE: perf, the names of the spellings seen so far, the getters would run a regex on each call.
const names: Record<string, string> = Object.create(null);

/**
 * The name of a unit in any spelling (`"hours"`, `"h"`, `"Hour"` are `"hour"`), the same as Day.js.
 */
const unitOf = (unit: string): string =>
  (names[unit] ??=
    short[unit] ??
    String(unit || "")
      .toLowerCase()
      .replace(/s$/, ""));

/**
 * Rounds toward zero, `0` for `-0.5` (not `-0`).
 */
const truncate = (value: number): number => Math.trunc(value) + 0;

type Parts = Partial<Record<string, number>>;

class Duration {
  $ms = 0;
  $d: Parts = {};
  $locale: string;

  constructor(input: unknown, unit: string | undefined, locale: string) {
    this.$locale = locale;

    // NOTE: A number of a unit is a number of milliseconds.
    if (unit) input = <number>input * <number>lengths[unitOf(unit)];

    if (input === undefined || typeof input === "number") {
      this.balance(input === undefined ? 0 : <number>input);
    } else if (input instanceof Duration) {
      this.$ms = input.$ms;
      this.$d = { ...input.$d };
    } else if (input instanceof Temporal.Duration) {
      this.assign({
        year: input.years,
        month: input.months,
        week: input.weeks,
        day: input.days,
        hour: input.hours,
        minute: input.minutes,
        second: input.seconds,
        // NOTE: Sub-millisecond parts are a fraction of a millisecond.
        millisecond: input.milliseconds + input.microseconds / 1e3 + input.nanoseconds / 1e6,
      });
    } else if (typeof input === "object" && input) {
      const parts: Parts = {};

      for (const key of Object.keys(input)) {
        parts[unitOf(key)] = (<Parts>input)[key]!;
      }

      this.assign(parts);
    } else if (typeof input === "string" && isoPattern.test(input)) {
      const [, sign, ...groups] = isoPattern.exec(input)!;
      const parts: Parts = {};

      // NOTE: A leading `-` negates every part (Day.js ignores it, `-P1D` is a day there).
      for (let index = 0; index < isoParts.length; index++) {
        parts[isoParts[index]!] = Number(groups[index] ?? 0) * (sign === "-" ? -1 : 1) + 0;
      }

      this.assign(parts);
    } else {
      // NOTE: Anything else is an invalid duration: no parts and `NaN` milliseconds.
      this.$ms = NaN;
    }
  }

  /**
   * Sets the parts as given, the total is each part's length (`NaN` for an unknown unit).
   */
  private assign(parts: Parts): void {
    let total = 0;
    this.$d = parts;

    for (const unit of Object.keys(parts)) {
      total += (parts[unit] || 0) * <number>lengths[unit];
    }

    this.$ms = total;
  }

  /**
   * Splits milliseconds into years, months, days, hours, minutes, seconds and milliseconds, each
   * rounded toward zero.
   */
  private balance(ms: number): void {
    const parts: Parts = {};

    this.$ms = ms;

    for (const unit of balanced) {
      const size = <number>lengths[unit];

      parts[unit] = truncate(ms / size);
      ms %= size;
    }

    parts["millisecond"] = ms;
    this.$d = parts;
  }

  get(unit: yugaType.Unit): number {
    const name = unitOf(unit);
    const value =
      name === "millisecond"
        ? this.$ms % 1e3
        : name === "week"
          ? truncate(this.$ms / <number>lengths["week"])
          : this.$d[name];

    // NOTE: `||` turns `NaN` and `-0` into `0`.
    return value || 0;
  }

  as(unit: yugaType.Unit): number {
    return this.$ms / <number>lengths[unitOf(unit)];
  }

  milliseconds(): number {
    return this.get("milliseconds");
  }
  seconds(): number {
    return this.get("seconds");
  }
  minutes(): number {
    return this.get("minutes");
  }
  hours(): number {
    return this.get("hours");
  }
  days(): number {
    return this.get("days");
  }
  weeks(): number {
    return this.get("weeks");
  }
  months(): number {
    return this.get("months");
  }
  years(): number {
    return this.get("years");
  }

  asMilliseconds(): number {
    return this.as("milliseconds");
  }
  asSeconds(): number {
    return this.as("seconds");
  }
  asMinutes(): number {
    return this.as("minutes");
  }
  asHours(): number {
    return this.as("hours");
  }
  asDays(): number {
    return this.as("days");
  }
  asWeeks(): number {
    return this.as("weeks");
  }
  asMonths(): number {
    return this.as("months");
  }
  asYears(): number {
    return this.as("years");
  }

  valueOf(): number {
    return this.$ms;
  }

  add(input: yugaType.DurationInput, unit?: yugaType.Unit, isSubtract?: boolean): Duration {
    const another = unit
      ? <number>input * <number>lengths[unitOf(unit)]
      : new Duration(input, undefined, this.$locale).$ms;

    return new Duration(this.$ms + another * (isSubtract ? -1 : 1), undefined, this.$locale);
  }

  subtract(input: yugaType.DurationInput, unit?: yugaType.Unit): Duration {
    return this.add(input, unit, true);
  }

  format(template?: string): string {
    return (template || "YYYY-MM-DDTHH:mm:ss").replace(formatPattern, (match, escaped) => {
      if (escaped) return <string>escaped;

      const [unit, width] = tokens[match]!;

      return String(this.$d[unit] ?? 0).padStart(width, "0");
    });
  }

  toISOString(): string {
    const { $d: d } = this;
    // NOTE: Day.js's rules: weeks are days, zero parts are left out, milliseconds are decimals of
    // the seconds, and a negative part makes the whole string negative.
    let seconds = d["second"] || 0;

    if (d["millisecond"]) {
      seconds += d["millisecond"] / 1e3;
      seconds = Math.round(seconds * 1e3) / 1e3;
    }

    const values = [
      d["year"],
      d["month"],
      (+d["day"]! || 0) + (d["week"] ? d["week"] * 7 : 0),
      d["hour"],
      d["minute"],
      seconds,
    ];
    const text = values.map((value, index) =>
      value ? `${Math.abs(value)}${"YMDHMS"[index]}` : ""
    );
    const time = text.slice(3).join("");
    const result = `${values.some((value) => value! < 0) ? "-" : ""}P${text.slice(0, 3).join("")}${
      time && "T"
    }${time}`;

    return result === "P" || result === "-P" ? "P0D" : result;
  }

  toJSON(): string {
    return this.toISOString();
  }

  humanize(withSuffix?: boolean): string {
    const ms = this.$ms;

    // NOTE: perf, the duration is the difference, fixed lengths need no instances.
    return relativeWords((unit) => ms / <number>lengths[unit], this.$locale, !withSuffix);
  }

  locale(): string;
  locale(preset: string | yugaType.Locale): Duration;
  locale(preset?: string | yugaType.Locale): string | Duration {
    if (!preset) return this.$locale;

    const that = this.clone();
    that.$locale = factory.locale(preset, undefined, true) ?? this.$locale;

    return that;
  }

  clone(): Duration {
    return new Duration(this, undefined, this.$locale);
  }

  toTemporal(): Temporal.Duration {
    const { $d: d } = this;
    const time = ["hour", "minute", "second", "millisecond"].map((unit) => d[unit] || 0);
    // NOTE: A fraction of hours, minutes, seconds or milliseconds spills into the next smaller part
    // (a microsecond, then a nanosecond), rounded to kill floating point noise.
    const factors = [60, 60, 1e3, 1e3, 1e3];
    const result: number[] = [];
    let spill = 0;

    for (let index = 0; index < 6; index++) {
      const value = (time[index] ?? 0) + spill;
      const whole = truncate(value);

      result.push(index === 5 ? Math.round(value) : whole);
      spill = Math.round((value - whole) * factors[index]! * 1e6) / 1e6;
    }

    return Temporal.Duration.from({
      years: d["year"] || 0,
      months: d["month"] || 0,
      weeks: d["week"] || 0,
      days: d["day"] || 0,
      hours: result[0]!,
      minutes: result[1]!,
      seconds: result[2]!,
      milliseconds: result[3]!,
      microseconds: result[4]!,
      nanoseconds: result[5]!,
    });
  }
}

let factory: yugaType.Factory;

/**
 * Durations, Day.js's `duration` plugin: `yuga.duration()`, `yuga.isDuration()` and
 * `instance.add(duration)` / `instance.subtract(duration)`.
 *
 * ```ts
 * import { duration } from "yugajs/plugin/duration";
 * yuga.plug(duration);
 * ```
 *
 * NOTE: `humanize` uses the words of `relativeTime` (`yugajs/extension/relative-time`).
 */
export const duration: yugaType.Plugin<undefined> = (_, yuga) => {
  factory = yuga;
  yuga.duration = (input, unit) => new Duration(input, unit, yuga.locale());
  yuga.isDuration = (value): value is yugaType.Duration => value instanceof Duration;

  const prototype = <yugaType.Mutable>Yuga.prototype;
  // NOTE: Always the previous `add`, other extensions wrap the same methods and each delegates to
  // what it found. perf, the check is one `instanceof`.
  type Shift = (this: yugaType.Yuga, value: number, unit?: yugaType.Unit) => yugaType.Yuga;
  const previousAdd = <Shift>prototype.add;
  const previousSubtract = <Shift>prototype.subtract;

  /**
   * The instance moved by the parts of a duration, in order: years, months, weeks, days (wall
   * clock), then the time as one absolute amount.
   *
   * NOTE: Raw parts rather than the getters, `weeks()` is the total's weeks (a duration of 10 days
   * has 1) and `milliseconds()` is the total modulo 1000.
   */
  const shift = ({ $d: d }: Duration, instance: yugaType.Yuga, sign: 1 | -1): yugaType.Yuga => {
    let result = instance;

    for (const [part, unit] of <const>[
      ["year", "y"],
      ["month", "M"],
      ["week", "w"],
      ["day", "d"],
    ]) {
      if (d[part]) result = previousAdd.call(result, d[part] * sign, unit);
    }

    return previousAdd.call(
      result,
      ((d["hour"] || 0) * 36e5 +
        (d["minute"] || 0) * 6e4 +
        (d["second"] || 0) * 1e3 +
        (d["millisecond"] || 0)) *
        sign
    );
  };

  prototype.add = function (value: number | yugaType.Duration, unit?: yugaType.Unit) {
    return value instanceof Duration
      ? shift(value, this, 1)
      : previousAdd.call(this, <number>value, unit);
  };
  prototype.subtract = function (value: number | yugaType.Duration, unit?: yugaType.Unit) {
    return value instanceof Duration
      ? shift(value, this, -1)
      : previousSubtract.call(this, <number>value, unit);
  };
};

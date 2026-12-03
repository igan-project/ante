import { test } from "vitest";
import { yuga } from "yugajs";
import { duration } from "yugajs/plugin/duration";

yuga.plug(duration);

const object: yuga.DurationObject = { hours: 1, minute: 30, s: 15, weeks: 1, years: 1, ms: 5 };
const temporal: Temporal.Duration = Temporal.Duration.from({ hours: 2 });
const other: yuga.Duration = yuga.duration(5, "minutes");
const inputs: yuga.DurationInput[] = [1000, "P1DT2H", object, temporal, other];

export const durations: yuga.Duration[] = [
  yuga.duration(),
  yuga.duration(1000),
  yuga.duration(90, "minutes"),
  yuga.duration(object),
  yuga.duration("PT1H"),
  yuga.duration(temporal),
  yuga.duration(other),
  ...inputs.map((input) => yuga.duration(input)),
];
export const is: boolean[] = [
  yuga.isDuration(other),
  yuga.isDuration(1),
  yuga.isDuration(undefined),
];

const value: unknown = other;

if (yuga.isDuration(value)) {
  value.asHours();
}

export const parts: number[] = [
  other.get("hours"),
  other.milliseconds(),
  other.seconds(),
  other.minutes(),
  other.hours(),
  other.days(),
  other.weeks(),
  other.months(),
  other.years(),
];
export const totals: number[] = [
  other.as("hours"),
  other.asMilliseconds(),
  other.asSeconds(),
  other.asMinutes(),
  other.asHours(),
  other.asDays(),
  other.asWeeks(),
  other.asMonths(),
  other.asYears(),
  other.valueOf(),
];
export const derived: yuga.Duration[] = [
  other.add(1),
  other.add(1, "hour"),
  other.add(object),
  other.add("PT1H"),
  other.add(temporal),
  other.add(other),
  other.subtract(1),
  other.subtract(1, "hour"),
  other.subtract(object),
  other.subtract(other),
  other.locale("fr"),
  other.locale(yuga.locale()),
  other.clone(),
];
export const strings: string[] = [
  other.format(),
  other.format("HH:mm:ss"),
  other.toISOString(),
  other.toJSON(),
  other.humanize(),
  other.humanize(true),
  other.locale(),
];
export const asTemporal: Temporal.Duration = other.toTemporal();

export const added: yuga.Yuga[] = [
  yuga().add(other),
  yuga().add(1000),
  yuga().subtract(other),
  yuga().subtract(1000),
];

test("plugin/duration types", () => {});

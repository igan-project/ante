import { vitestReport } from "@igan/vitest-report";
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const src = (root: string) => fileURLToPath(new URL(root, import.meta.url));
const resolve = {
  alias: [
    {
      find: /^@\/(.+)\.js$/,
      replacement: `${src("src")}/$1`,
    },
  ],
};

// NOTE: `REPORT=1` writes the CI report page (tests, benchmarks, `meta.json`) to `site/`. Reporters
// passed on the command line would replace these, so CI doesn't pass any.
const report = process.env["REPORT"]
  ? {
      reporters: [
        "default",
        vitestReport({
          outDir: "site",
          subject: "antejs",
          repository: "https://github.com/igan-project/ante",
          footer: "antejs is part of igan, a set of libraries for calendars and scheduling.",
          descriptions: {
            tests:
              "Every square is one test, grouped by file. Most compare antejs against Day.js and Moment directly; the rest check behavior neither library has.",
          },
        }),
      ],
    }
  : {};

export default defineConfig({
  test: {
    ...report,
    projects: [
      {
        resolve,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
          // NOTE: A fixed time zone with DST keeps offset and DST transition tests deterministic.
          env: { TZ: "America/New_York" },
        },
      },
      {
        test: {
          name: "bundle",
          include: ["tests/bundle/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
          // NOTE: Benchmarks run against the built bundle, the same code consumers import.
          benchmark: {
            include: ["benchmarks/**/*.bench.ts"],
          },
        },
      },
    ],
  },
});

import { benchmarkProfiler, vitestReport } from "@igan/vitest-report";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const unitTests = ["tests/unit/**/*.{test,spec}.?(c|m)[jt]s?(x)"];
// NOTE: A fixed time zone with DST keeps offset and DST transition tests deterministic.
const timeZone = "America/New_York";
const resolve = {
  alias: [
    // NOTE: Extensions and plugins import `yugajs`, the source (not `dist`) and the same instance the
    // tests import through `@/`.
    { find: /^yugajs$/, replacement: fromRoot("src/index.ts") },
    // NOTE: Extensions and plugins can import each other (`yugajs/extension/localized-format`).
    {
      find: /^yugajs\/(extension|plugin)\/(.+)$/,
      replacement: `${fromRoot("src")}/$1/$2/index.ts`,
    },
    {
      find: /^@\/(.+)\.js$/,
      replacement: `${fromRoot("src")}/$1`,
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
          subject: "yugajs",
          repository: "https://github.com/igan-project/yuga",
          footer: "yugajs is part of igan, a set of libraries for calendars and scheduling.",
          descriptions: {
            tests:
              "Every square is one test, grouped by file. Most compare yugajs against Day.js and Moment directly; the rest check behavior neither library has.",
          },
        }),
      ],
    }
  : {};

export default defineConfig({
  test: {
    ...report,
    // NOTE: `pnpm test:coverage` (the unit project), the thresholds are per file so a new extension or
    // plugin without tests fails the run.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/declarations/**", "src/**/*.d.ts"],
      reporter: ["text", "text-summary"],
      thresholds: { perFile: true, statements: 98, branches: 92, functions: 93, lines: 98 },
    },
    projects: [
      {
        resolve,
        test: {
          name: "unit",
          include: unitTests,
          setupFiles: ["tests/unit/setup.ts"],
          env: { TZ: timeZone },
        },
      },
      {
        // NOTE: An app's view of the built types (`pnpm build` first), see `tests/types/tsconfig.json`.
        test: {
          name: "types",
          include: [],
          typecheck: {
            enabled: true,
            only: true,
            include: ["tests/types/{extension,plugin}/**/*.test-d.ts", "tests/types/all.test-d.ts"],
            tsconfig: "tests/types/tsconfig.json",
          },
        },
      },
      {
        // NOTE: Core alone, what it lacks without an extension (one program of its own).
        test: {
          name: "types (core)",
          include: [],
          typecheck: {
            enabled: true,
            only: true,
            include: ["tests/types/core/*.test-d.ts"],
            tsconfig: "tests/types/core/tsconfig.json",
          },
        },
      },
      {
        test: {
          name: "bundle",
          include: ["tests/bundle/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
          // NOTE: Benchmarks run against the built bundle, the same code consumers import.
          benchmark: {
            include: ["benchmarks/**/*.bench.ts"],
            // NOTE: `VITEST_REPORT_PROFILE=1` profiles every benchmark (CPU and memory flame graphs in
            // `profiles.json`) instead of measuring it, otherwise Vitest measures as usual.
            provider: benchmarkProfiler(),
          },
        },
      },
      {
        resolve: {
          alias: [
            ...resolve.alias,
            // NOTE: Moment.js's locale files are UMD, in a browser they don't register on the Moment.js
            // Vite serves. Its ESM build's locale files import `../moment`, the same instance.
            { find: /^moment$/, replacement: fromRoot("node_modules/moment/dist/moment.js") },
            {
              find: /^moment\/locale\/(.+)$/,
              replacement: `${fromRoot("node_modules/moment/dist/locale")}/$1`,
            },
          ],
        },
        test: {
          name: "browser",
          include: unitTests,
          // NOTE: Node.js only: `inspect.test.ts` reads `util.inspect` (`process.getBuiltinModule`),
          // `system-zone.test.ts` and `dst-system.test.ts` change `TZ` at runtime.
          exclude: [
            "tests/unit/inspect.test.ts",
            "tests/unit/system-zone.test.ts",
            "tests/unit/dst-system.test.ts",
          ],
          setupFiles: ["tests/browser/setup.ts", "tests/unit/setup.ts"],
          browser: {
            enabled: true,
            headless: true,
            // NOTE: Browsers can't read `TZ`, the context pins the same time zone (and locale) as the
            // unit project.
            provider: playwright({
              contextOptions: { timezoneId: timeZone, locale: "en-US" },
            }),
            instances: [{ browser: "chromium" }, { browser: "firefox" }, { browser: "webkit" }],
          },
        },
      },
    ],
  },
});

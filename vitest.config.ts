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

export default defineConfig({
  test: {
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

import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/plugin/index.ts",
    "src/plugin/*/index.ts",
    "src/extension/index.ts",
    "src/extension/*/index.ts",
  ],
  minify: true,
  treeshake: {
    moduleSideEffects: false,
    propertyReadSideEffects: false,
  },
  deps: {
    neverBundle: true,
  },
  platform: "neutral",
  copy: [{ from: "src/declarations/*.d.ts", to: "dist/declarations" }],
});

/*
 * Type-checks each file here against the built types (`pnpm build` first), the way an app sees
 * them: `yugajs` through the package's `exports`, without the repository's `paths` to `src` or its
 * `src/declarations`.
 *
 * Each file is a program of its own, so an extension's file imports only core and that extension:
 * a type it needs but doesn't load fails there, instead of being found through another file's
 * import. `all.ts` installs everything together.
 */
import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { promisify } from "node:util";

const root = import.meta.dirname;
const tsc = join(root, "../../node_modules/.bin/tsc");
const files = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".ts") && file !== "check.ts")
  .toSorted();

// NOTE: Every entry of the package's `exports` needs a file here, so an extension or a plugin can't
// ship without its types being checked.
const exportsMap = (
  JSON.parse(readFileSync(join(root, "../../package.json"), "utf8")) as {
    exports: Record<string, unknown>;
  }
).exports;
const expected = new Set<string>(["all.ts", "core.ts", "dayjs-core-plugins.ts"]);

for (const key of Object.keys(exportsMap)) {
  if (key === "./extension" || key === "./plugin") expected.add(`${key.slice(2)}/index.ts`);
  else if (key.endsWith("/*") && !key.startsWith("./declarations")) {
    const kind = key.slice(2, -2);

    for (const dir of readdirSync(join(root, "../../src", kind), { withFileTypes: true })) {
      if (dir.isDirectory()) expected.add(`${kind}/${dir.name}.ts`);
    }
  }
}

const missing = [...expected].filter((file) => !files.includes(file)).toSorted();

if (missing.length > 0) {
  console.error(
    `No type test for: ${missing.map((file) => `tests/types/${file}`).join(", ")}. Every export of the package needs one.`
  );
  process.exit(1);
}

const results = await Promise.all(
  files.map(async (file) => {
    try {
      await promisify(execFile)(tsc, [
        "--ignoreConfig",
        "--noEmit",
        "--strict",
        "--exactOptionalPropertyTypes",
        "--module",
        "nodenext",
        "--lib",
        "es2025,esnext.temporal,dom",
        "--types",
        "",
        join(root, file),
      ]);
      return { file, output: "" };
    } catch (error) {
      return { file, output: String((error as { stdout?: string }).stdout ?? error) };
    }
  })
);

const failed = results.filter(({ output }) => output);

for (const { file, output } of failed) {
  console.error(`✗ ${file}\n${output.replaceAll(root + "/", "")}`);
}

console.log(
  `${files.length - failed.length} of ${files.length} files type-check against dist (${relative(process.cwd(), root)}).`
);
process.exitCode = failed.length ? 1 : 0;

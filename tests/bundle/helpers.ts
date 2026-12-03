import { spawnSync } from "node:child_process";
import { globSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * The repository root, the package every test here resolves `yugajs` from.
 */
export const root = fileURLToPath(new URL("../..", import.meta.url));

export const fromRoot = (path: string) => `${root}${path}`;

export const read = (path: string) => readFileSync(fromRoot(path), "utf8");

export const packageJson = <
  {
    exports: Record<string, string | Record<string, string | Record<string, string>>>;
    sideEffects?: boolean;
  }
>JSON.parse(read("package.json"));

const directories = (path: string) =>
  readdirSync(fromRoot(path), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted();

/**
 * The extensions and plugins of the source, the bundle has to ship every one of them.
 */
export const extensions = directories("src/extension");
export const plugins = directories("src/plugin");

/**
 * Every file the build wrote, relative to the root (`dist/extension/iso/index.js`).
 */
export const distFiles = (pattern = "dist/**/*") => globSync(pattern, { cwd: root }).toSorted();

/**
 * Every JavaScript file of the build, `dist/index.js` first.
 */
export const distScripts = () => distFiles("dist/**/*.js");

/**
 * The entries that apps import: core, then `dist/extension/*` and `dist/plugin/*`.
 */
export const entryScripts = () =>
  distScripts().filter(
    (file) => file === "dist/index.js" || /^dist\/(extension|plugin)\/[^/]+\/index\.js$/.test(file)
  );

/**
 * Where an `exports` subpath resolves to (`./extension/iso`), for the condition. Supports the
 * single `*` patterns of this package's `exports`.
 */
export const resolveExport = (
  subpath: string,
  condition: "import" | "types"
): string | undefined => {
  for (const [key, target] of Object.entries(packageJson.exports)) {
    const [prefix, suffix] = key.split("*");
    const matches =
      suffix === undefined
        ? key === subpath
        : subpath.startsWith(prefix!) &&
          subpath.endsWith(suffix) &&
          subpath.length > prefix!.length + suffix.length;
    if (!matches) continue;

    // NOTE: `"."` nests its conditions under `import` (`types` and `default`), the others have `types`
    // and `import` at the top.
    const nested = typeof target === "object" ? target["import"] : undefined;
    const conditions = <Record<string, string | undefined>>(
      (typeof nested === "object" ? { import: nested["default"], types: nested["types"] } : target)
    );
    const path = conditions[condition];

    // NOTE: Node.js replaces every `*` of the target with the match, not only the first.
    return suffix === undefined
      ? path
      : path?.replaceAll("*", subpath.slice(prefix!.length, subpath.length - suffix.length));
  }
};

/**
 * Runs an ES module script in a new Node.js process from the root (so `yugajs` resolves to the
 * package itself, the way an app resolves it) and returns what it printed. The script prints one
 * JSON line.
 */
export const run = (script: string, flags: string[] = [], env: Record<string, string> = {}) => {
  const result = spawnSync(process.execPath, [...flags, "--input-type=module", "-e", script], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });

  if (result.status !== 0) throw new Error(`node exited with ${result.status}:\n${result.stderr}`);

  return <unknown>JSON.parse(result.stdout);
};

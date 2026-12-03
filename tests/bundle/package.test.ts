import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import {
  distFiles,
  extensions,
  fromRoot,
  packageJson,
  plugins,
  resolveExport,
  root,
} from "./helpers.js";

// NOTE: What `npm publish` would upload, `--ignore-scripts` keeps `npm` from building or running
// anything.
let tarball: string[] = [];

beforeAll(() => {
  const [pack] = <{ files: { path: string }[] }[]>JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
  );

  tarball = pack!.files.map(({ path }) => path).toSorted();
}, 30_000);

/**
 * Every subpath of the `exports` that an app can import (`./extension/iso`).
 */
const subpaths = [
  ".",
  "./plugin",
  "./extension",
  ...extensions.map((name) => `./extension/${name}`),
  ...plugins.map((name) => `./plugin/${name}`),
];

const declarations = distFiles("dist/declarations/*.d.ts");

describe("Package contents", () => {
  it("should ship the files of every export, scripts and types", () => {
    for (const subpath of subpaths) {
      for (const condition of <const>["import", "types"]) {
        const path = resolveExport(subpath, condition);

        expect(path, `${subpath} ${condition}`).toBeTypeOf("string");
        expect(tarball, `${subpath} ${condition}`).toContain(path!.slice(2));
      }
    }
  });

  it("should ship the literal targets of the exports", () => {
    const targets = Object.values(packageJson.exports)
      .flatMap((value) => (typeof value === "string" ? [value] : Object.values(value)))
      .flatMap((value) => (typeof value === "string" ? [value] : Object.values(value)))
      .filter((path) => !path.includes("*"));

    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) expect(tarball, `${target}`).toContain(target.slice(2));
  });

  it("should ship the declarations of `./declarations/*`", () => {
    expect(declarations.length).toBeGreaterThan(0);

    for (const file of declarations) {
      const name = file.slice("dist/declarations/".length, -".d.ts".length);

      expect(resolveExport(`./declarations/${name}`, "types")).toBe(`./${file}`);
      expect(tarball).toContain(file);
    }
  });

  it("should ship the readme, the license and the manifest", () => {
    expect(tarball).toEqual(expect.arrayContaining(["README.md", "LICENSE", "package.json"]));
  });

  it("should ship nothing else", () => {
    const expected = new Set<string>(["README.md", "LICENSE", "package.json", ...declarations]);

    for (const subpath of subpaths) {
      for (const condition of <const>["import", "types"])
        expected.add(resolveExport(subpath, condition)!.slice(2));
    }

    expect(tarball.filter((path) => !expected.has(path))).toEqual([]);
    expect(
      tarball.filter((path) => !/^dist\/|^(README\.md|LICENSE|package\.json)$/.test(path))
    ).toEqual([]);
    expect(tarball.filter((path) => /\.map$|tsbuildinfo|^(src|tests)\//.test(path))).toEqual([]);
  });

  it("should ship every file of `dist`", () => {
    // NOTE: A chunk the build adds that no `exports` entry reaches would be missing from the tarball.
    expect(distFiles("dist/**/*.{js,ts}")).toEqual(
      tarball.filter((path) => path.startsWith("dist/"))
    );
  });
});

describe("Exports", () => {
  it("should resolve every extension and plugin of the source in `dist`", () => {
    expect(extensions).toHaveLength(21);
    expect(plugins).toHaveLength(3);

    for (const subpath of subpaths) {
      for (const condition of <const>["import", "types"]) {
        const path = resolveExport(subpath, condition);

        expect(path, `${subpath} ${condition}`).toMatch(/^\.\/dist\//);
        expect(existsSync(fromRoot(path!.slice(2))), `${subpath} ${condition}`).toBe(true);
      }
    }
  });

  it("should not export anything `dist` doesn't build", () => {
    // NOTE: The reverse of the above, a directory of `dist` without a source directory is stale.
    const built = distFiles("dist/{extension,plugin}/*/index.js").map((file) =>
      file.split("/").slice(1, 3).join("/")
    );

    expect(built).toEqual(
      [
        ...extensions.map((name) => `extension/${name}`),
        ...plugins.map((name) => `plugin/${name}`),
      ].toSorted()
    );
  });
});

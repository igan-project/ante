// NOTE: Unit and browser project setup (see `vitest.config.ts`), the fast-check configuration of every
// property (`test.prop` from `@fast-check/vitest`, the shared arbitraries are in `arbitraries.ts`).
// The fixed seed makes every run generate the same values, `numRuns` is the default, most
// properties pick their own. Example-based tests keep Vitest's `it`: the `it` and `test` of
// `@fast-check/vitest` run a plain test `numRuns` times.
//
// A failing property prints its seed and the path of the shrunk counterexample:
//
//   Property failed after 12 tests
//   { seed: 20261202, path: "11:3:0", endOnFailure: true }
//   Counterexample: [8640000000000000, "UTC"]
//
// To replay it, pass both to that property, `test.prop([...], { seed: 20261202, path: "11:3:0" })`,
// it then runs the counterexample alone. To explore other values, change the seed here (or pass
// another `seed` to one property), and add what it finds to the property's `examples`.
import fc from "fast-check";

fc.configureGlobal({ seed: 20_261_202, numRuns: 100 });

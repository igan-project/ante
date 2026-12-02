---
"yugajs": minor
---

Add the `yugajs/extension/array-support` and `yugajs/extension/object-support` extensions: `yuga([2024, 4, 15])` and `yuga({ year: 2024, month: 4 })` parse, and `set`, `add` and `subtract` take objects (applied in key order), the same as Day.js's `arraySupport` and `objectSupport`. Years 0-99 stay as written.

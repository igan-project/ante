---
"yugajs": patch
---

Ship the types that core's declarations augment to apps. `dist/index.d.ts` didn't load `dist/declarations` (or `yuga.Extension` and `yuga.Plugin`), so in an app `yuga.Locale` had none of its fields and a custom locale didn't type-check.

An instance can be typed as `Yuga` (`const day: Yuga = yuga()`, like Day.js's `Dayjs`): the class no longer declares a private `$d`, which made `yuga()`'s result not assignable to it.

`yuga.plug(localeData)` now loads the `LocaleData` type (`yuga.localeData()` returned an unresolved `LocaleData`), and `yuga.extend(extension, config)` rejects a config for an extension that takes none, as `yuga.plug` does.

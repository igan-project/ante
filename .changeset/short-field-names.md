---
"yugajs": minor
---

**Breaking:** the instance fields have shorter names, which saves 48 B (brotli) of core together with the `Yuga.create` change below: `$epoch` is now `$e`, `$zone` is `$z`, `$locale` is `$l`, `$Temporal` is `$T` and `$valid` is `$v`. Extensions that read the old names need to use the new ones; the methods (`valueOf()`, `tz()`, `locale()`, `toTemporal()`, `isValid()`) are unchanged.

**Breaking:** `Yuga.create(epoch, zone, localeName?, temporal?)` takes the locale before the zoned date time cache (it was `Yuga.create(epoch, zone, temporal?, localeName?)`), so passing a locale no longer needs an `undefined` in between.

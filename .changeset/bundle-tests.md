---
"yugajs": patch
---

Declare `"sideEffects": false`, so bundlers drop an extension or plugin an app imports without using (importing only defines it, `yuga.extend` and `yuga.plug` install it). `constructor.name` of an instance reads `Yuga` (and a duration's `Duration`) in the minified bundle instead of a letter that changed with every build.

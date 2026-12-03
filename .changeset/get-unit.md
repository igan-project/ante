---
"yugajs": patch
---

Faster `get(unit)`: the unit fields are read straight from the cache, and mixed-case spellings such as `get("Hour")` are resolved once instead of lowercased on every call.

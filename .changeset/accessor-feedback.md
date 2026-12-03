---
"yugajs": patch
---

Faster unit getters (`year()`, `month()`, `quarter()`, …). Each accessor is its own function, so reading one unit no longer slows the others, and instances from `Yuga.create` share the hidden class of `new Yuga()`.

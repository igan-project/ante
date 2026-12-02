---
"yugajs": minor
---

Add core hooks for extensions: `yuga.$.handlers` (`parse` and `add` handlers by constructor, for the parsables and the `add` / `subtract` values core doesn't read), and `yuga.$.preparse`, `yuga.$.parseFormat` and `yuga.$.postformat`. `formatToken` formatters get a third argument, the formatter, to format a template without `postformat`. `array-support`, `object-support`, `pre-parse-post-format`, `localized-format` and the `duration` plugin use them instead of wrapping `yuga.$.parse`, `add`, `subtract` and `format`, so the order extensions are installed in no longer matters and the wrappers' cost on every `yuga(…)`, `add` and `format` call is gone.

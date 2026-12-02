import { Yuga, yuga } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    export interface Locale {
      /**
       * Rewrites a string before it's parsed (`"٢٠٢٤-٠٥-١٥"` to `"2024-05-15"`), Day.js's
       * `preparse`. Needs the `preParsePostFormat` extension.
       */
      preparse?: (input: string) => string;

      /**
       * Rewrites the result of `format` (`"2024-05-15"` to `"٢٠٢٤-٠٥-١٥"`), Day.js's `postformat`.
       * Needs the `preParsePostFormat` extension.
       */
      postformat?: (output: string) => string;
    }
  }
}

/**
 * Day.js's `preParsePostFormat`: string parsables go through the locale's `preparse` (the config's
 * locale, or the global one), and `format` results through the instance's locale's `postformat`.
 *
 * NOTE: `Intl` locales have no such hooks (`Intl` formats native digits itself), register a locale
 * object that has them. Unlike Day.js, `fromNow` and `toNow` (`relativeTime`) don't apply
 * `postformat`.
 */
export const preParsePostFormat: yuga.Extension<void> = () => {
  const { parse } = yuga.$;
  const { format } = Yuga.prototype;

  yuga.$.parse = function (this: typeof yuga.$, config, timeZone) {
    if (typeof config.parsable === "string") {
      const name = config.locale ? yuga.locale(config.locale, undefined, true) : yuga.locale();
      const preparse = name && yuga.locales[name]?.preparse;

      if (preparse) config = { ...config, parsable: preparse(config.parsable) };
    }

    return parse.call(this, config, timeZone);
  };

  Yuga.prototype.format = function (this: yuga.Yuga, template) {
    const { postformat } = yuga.locales[this.locale()] ?? {};
    const result = format.call(this, template);

    return postformat ? postformat(result) : result;
  };
};

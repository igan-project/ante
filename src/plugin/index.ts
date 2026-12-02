import { type yuga as yugaType } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    /**
     * A plugin is used to create separate structures to the yuga.
     */
    export type Plugin<TConfig> = (pluginConfig: TConfig, yugaFactory: yuga.Factory) => void;
  }
}

export const definePlugin = <TConfig>(plugin: yugaType.Plugin<TConfig>): yugaType.Plugin<TConfig> =>
  plugin;

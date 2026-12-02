import { type yuga as yugaType } from "yugajs";

declare module "yugajs" {
  export namespace yuga {
    /**
     * An extension is used to extend the existing yuga structure.
     */
    export type Extension<TConfig> = (extensionConfig: TConfig, yugaClass: yuga.YugaClass) => void;
  }
}

export const defineExtension = <TConfig>(
  extension: yugaType.Extension<TConfig>
): yugaType.Extension<TConfig> => extension;

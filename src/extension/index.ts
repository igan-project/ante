import { type ante as anteType } from "antejs";

declare module "antejs" {
  export namespace ante {
    /**
     * An extension is used to extend the existing ante structure.
     */
    export type Extension<TConfig> = (extensionConfig: TConfig, anteClass: ante.AnteClass) => void;
  }
}

export const defineExtension = <TConfig>(
  extension: anteType.Extension<TConfig>
): anteType.Extension<TConfig> => extension;

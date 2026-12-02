import { type ante as anteType } from "@igan/ante";

declare module "@igan/ante" {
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

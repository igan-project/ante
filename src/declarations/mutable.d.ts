import "@igan/ante";

declare module "@igan/ante" {
  export namespace ante {
    export type Mutable = { -readonly [K in keyof ante.Ante]: ante.Ante[K] };
  }
}

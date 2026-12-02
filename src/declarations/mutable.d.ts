import "yuga";

declare module "yuga" {
  export namespace yuga {
    export type Mutable = { -readonly [K in keyof yuga.Yuga]: yuga.Yuga[K] };
  }
}

import { defineConfig } from "tsup";

export default defineConfig({
  clean: true,
  dts: true,
  entry: ["src/index.ts"],
  external: ["@codemirror/language", "@codemirror/state", "@lezer/markdown"],
  format: ["esm", "cjs"],
  sourcemap: true,
});

import { defineConfig } from "tsup";

export default defineConfig({
  clean: true,
  dts: true,
  entry: ["src/index.ts"],
  external: [
    "@codemirror/lang-markdown",
    "@codemirror/language",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/markdown",
    "react",
    "react-dom",
    "react-dom/client",
  ],
  format: ["esm", "cjs"],
  sourcemap: true,
});

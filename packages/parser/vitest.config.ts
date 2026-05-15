import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const SOURCE_ROOT = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": SOURCE_ROOT,
    },
  },
  test: {
    environment: "node",
  },
});

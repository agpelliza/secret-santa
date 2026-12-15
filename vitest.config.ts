import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/db/**/*.test.ts"],
    setupFiles: ["tests/support/load-env.ts"],
    // Database tests share one local database.
    fileParallelism: false,
    reporters: ["default", "junit"],
    outputFile: { junit: "test-results/unit.xml" },
  },
});

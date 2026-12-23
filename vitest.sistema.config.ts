import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

if (existsSync(".env")) process.loadEnvFile(".env");

// Os testes do sistema completo são lentos e ficam separados dos outros.
export default defineConfig({
  test: {
    include: ["analista/sistema/**/*.test.ts"],
    testTimeout: 5 * 60 * 1000,
  },
});

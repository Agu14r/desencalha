import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["{loja,analista,banco}/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "analista/sistema/**"],
  },
});

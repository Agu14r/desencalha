import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["{loja,analista,banco}/**/*.test.{ts,tsx}"],
    // Remover quando o primeiro teste existir (tarefa 1.5).
    passWithNoTests: true,
  },
});

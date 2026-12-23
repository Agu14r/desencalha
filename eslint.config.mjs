import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
  globalIgnores([
    "**/node_modules/",
    "**/.next/",
    "**/next-env.d.ts",
    "coverage/",
    "relatorios/",
    "banco/src/gerado/",
  ]),
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: "loja/" } } },
  {
    // Só os testes podem ver as respostas certas.
    files: ["analista/**", "loja/**"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/gabarito", "**/gabarito.ts", "**/banco/src/dados/**"],
              message:
                "Só os testes podem ler o gabarito e os dados inventados.",
            },
          ],
        },
      ],
    },
  },
  {
    // O analista só conhece a loja pelo site, como em uma loja de verdade.
    files: ["analista/**"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/loja/**",
                "**/gabarito",
                "**/gabarito.ts",
                "**/banco/src/dados/**",
              ],
              message:
                "O analista não pode ler a loja, o gabarito nem os dados inventados.",
            },
          ],
        },
      ],
    },
  },
  // Fica por último: desliga as regras de estilo, que são do Prettier.
  prettier,
]);

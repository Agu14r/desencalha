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
  // Fica por último: desliga as regras de estilo, que são do Prettier.
  prettier,
]);

// Roda o Vitest. No Windows, o terminal do VS Code pode abrir a pasta como
// "c:" em vez de "C:", e o Vitest não acha os testes. Aqui o caminho é
// trocado pelo que o sistema usa antes de o Vitest carregar.
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

const raiz = realpathSync.native(import.meta.dirname);
process.chdir(raiz);
await import(pathToFileURL(`${raiz}/node_modules/vitest/vitest.mjs`).href);

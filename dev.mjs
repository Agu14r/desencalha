// Abre a loja e o painel juntos. Ctrl + C fecha os dois.
// "npm run abrir" usa a loja compilada, como um cliente a veria. "npm run dev"
// mostra na hora o que mudou no código, mas é bem mais lento.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

if (existsSync(".env")) process.loadEnvFile(".env");
const env = {
  ...process.env,
  PAINEL_URL: process.env.PAINEL_URL || "http://localhost:4000",
};
const pasta = (nome) => fileURLToPath(new URL(nome, import.meta.url));
const next = pasta("node_modules/next/dist/bin/next");

const processos = [
  spawn(
    process.execPath,
    [next, process.argv.includes("--pronta") ? "start" : "dev"],
    {
      cwd: pasta("loja"),
      env,
      stdio: "inherit",
    },
  ),
  spawn(process.execPath, ["src/servir.ts"], {
    cwd: pasta("analista"),
    env,
    stdio: "inherit",
  }),
];
// Se um parar, o outro não serve para nada sozinho.
for (const processo of processos) {
  processo.on("exit", (codigo) => {
    for (const outro of processos) outro.kill();
    process.exitCode ||= codigo ?? 0;
  });
}
process.on("SIGINT", () => {});

import { spawn } from "node:child_process";
import { setTimeout as esperar } from "node:timers/promises";
import { fileURLToPath } from "node:url";

/** Abre a loja já compilada em uma porta, com os defeitos pedidos. */
export async function abrirLoja(porta: number, defeitos: string, painel = "") {
  const processo = spawn(
    process.execPath,
    [
      fileURLToPath(
        new URL("../../node_modules/next/dist/bin/next", import.meta.url),
      ),
      "start",
      "-p",
      String(porta),
    ],
    {
      cwd: fileURLToPath(new URL("../../loja/", import.meta.url)),
      env: { ...process.env, DEFEITOS: defeitos, PAINEL_URL: painel },
      stdio: "ignore",
    },
  );
  const endereco = `http://localhost:${porta}`;
  const fechar = () => processo.kill();

  for (let i = 0; i < 100; i++) {
    const resposta = await fetch(endereco).catch(() => null);
    if (resposta?.ok) return { endereco, fechar };
    await esperar(200);
  }
  fechar();
  throw new Error('A loja não abriu. Rode "npm run build" antes dos testes.');
}

// O comando "npm run analisar".
import { fileURLToPath } from "node:url";
import { conectar } from "@desencalha/banco";
import { analisar } from "./analisar.ts";
import { contar } from "./formatos.ts";

const loja = process.env.LOJA_URL || "http://localhost:3000";
const pastaDosRelatorios = fileURLToPath(
  new URL("../../relatorios/", import.meta.url),
);

console.log(`Analisando a loja em ${loja}. Leva cerca de um minuto.`);
const banco = conectar();
try {
  const { robo, diagnosticos, plano, relatorio } = await analisar({
    banco,
    loja,
    pastaDosRelatorios,
  });
  console.log(`
${contar(robo.erros.length, "erro encontrado", "erros encontrados")} na loja
${contar(diagnosticos.length, "produto parado", "produtos parados")}
${contar(plano.length, "ação sugerida", "ações sugeridas")}

Relatório: ${relatorio}`);
} catch (erro) {
  console.error(
    `\nA análise não terminou. ${erro instanceof Error ? erro.message : erro}`,
  );
  process.exitCode = 1;
} finally {
  await banco.$disconnect();
}

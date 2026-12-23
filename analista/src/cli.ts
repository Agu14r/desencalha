// O comando "npm run analisar", para rodar sem o pop-up.
import { conectar } from "@desencalha/banco";
import { analisar, PASTA_DOS_RELATORIOS } from "./analisar.ts";
import { contar } from "./formatos.ts";

const loja = process.env.LOJA_URL || "http://localhost:3000";

console.log(`Analisando a loja em ${loja}. Leva cerca de meio minuto.`);
const banco = conectar();
try {
  const { robo, diagnosticos, plano, pagina } = await analisar({
    banco,
    loja,
    pastaDosRelatorios: PASTA_DOS_RELATORIOS,
  });
  console.log(`
${contar(robo.erros.length, "erro encontrado", "erros encontrados")} na loja
${contar(diagnosticos.length, "produto parado", "produtos parados")}
${contar(plano.length, "ação sugerida", "ações sugeridas")}

Painel: ${pagina}`);
} catch (erro) {
  console.error(
    `\nA análise não terminou. ${erro instanceof Error ? erro.message : erro}`,
  );
  process.exitCode = 1;
} finally {
  await banco.$disconnect();
}

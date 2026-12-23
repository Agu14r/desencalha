import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { PrismaClient } from "@desencalha/banco";
import { guardarAnalise } from "./guardar.ts";
import { montarPlano, type Acao } from "./plano/montar.ts";
import { escreverRelatorio } from "./relatorio/index.ts";
import { testarLoja } from "./robo/index.ts";
import type { ResultadoDoRobo } from "./robo/tipos.ts";
import { carregarDados } from "./vendas/carregar.ts";
import { diagnosticar, type Diagnostico } from "./vendas/diagnostico.ts";
import type { ProdutoDaLoja } from "./vendas/tipos.ts";

export interface DadosDaAnalise {
  hoje: Date;
  produtos: ProdutoDaLoja[];
  /** O nome de cada produto, pelo slug. */
  nomes: Map<string, string>;
  robo: ResultadoDoRobo;
  diagnosticos: Diagnostico[];
  plano: Acao[];
}

interface Opcoes {
  banco: PrismaClient;
  /** O endereço da loja, como "http://localhost:3000". */
  loja: string;
  /** Onde criar a pasta desta análise. */
  pastaDosRelatorios: string;
}

/** Analisa as vendas, testa a loja, grava o resultado e escreve o relatório. */
export async function analisar({ banco, loja, pastaDosRelatorios }: Opcoes) {
  const { hoje, produtos } = await carregarDados(banco);
  const analise = await banco.analise.create({
    data: { dataDeReferencia: hoje },
  });

  try {
    const quando = analise.inicio
      .toISOString()
      .slice(0, 19)
      .replace(/\D/g, "-");
    const pasta = join(pastaDosRelatorios, `${quando}-analise-${analise.id}`);

    const robo = await testarLoja(loja, join(pasta, "provas"));
    const diagnosticos = diagnosticar(produtos, hoje, robo);
    const dados: DadosDaAnalise = {
      hoje,
      produtos,
      nomes: new Map(produtos.map((p) => [p.slug, p.nome])),
      robo,
      diagnosticos,
      plano: montarPlano(robo.erros, diagnosticos, hoje),
    };

    const relatorio = join(pasta, "index.html");
    await mkdir(pasta, { recursive: true });
    await writeFile(relatorio, escreverRelatorio(dados));
    await guardarAnalise(banco, analise.id, dados);
    return { ...dados, id: analise.id, relatorio };
  } catch (erro) {
    await banco.analise.update({
      where: { id: analise.id },
      data: { situacao: "falhou", fim: new Date() },
    });
    throw erro;
  }
}

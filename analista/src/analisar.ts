import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PrismaClient } from "@desencalha/banco";
import { guardarAnalise } from "./guardar.ts";
import {
  chaveDoErro,
  montarPainel,
  type AnaliseAnterior,
} from "./painel/dados.ts";
import { escreverPagina } from "./painel/pagina.ts";
import { montarPlano, type Acao } from "./plano/montar.ts";
import { testarLoja } from "./robo/index.ts";
import type { Andamento, ResultadoDoRobo } from "./robo/tipos.ts";
import { carregarDados, type NumerosDoDia } from "./vendas/carregar.ts";
import { diagnosticar, type Diagnostico } from "./vendas/diagnostico.ts";
import type { ProdutoDaLoja } from "./vendas/tipos.ts";

export interface DadosDaAnalise {
  hoje: Date;
  produtos: ProdutoDaLoja[];
  dias: NumerosDoDia[];
  diasDoProduto: Map<string, NumerosDoDia[]>;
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
  aoAvancar?: (andamento: Andamento) => void;
}

export const PASTA_DOS_RELATORIOS = fileURLToPath(
  new URL("../../relatorios/", import.meta.url),
);

export const ARQUIVO_DA_FONTE = createRequire(import.meta.url).resolve(
  "@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2",
);

/** O nome da pasta de uma análise, como "2026-12-23-05-10-54-analise-4". */
export const pastaDaAnalise = ({ id, inicio }: { id: number; inicio: Date }) =>
  `${inicio.toISOString().slice(0, 19).replace(/\D/g, "-")}-analise-${id}`;

/** A pasta da análise mais nova que tem um painel, ou `null`. */
export async function acharUltimaPasta(
  pastaDosRelatorios: string,
): Promise<string | null> {
  const pastas = await readdir(pastaDosRelatorios).catch(() => []);
  return (
    pastas
      .filter((nome) =>
        existsSync(join(pastaDosRelatorios, nome, "painel.json")),
      )
      .sort()
      .at(-1) ?? null
  );
}

/** Analisa as vendas, testa a loja, grava o resultado e escreve o painel. */
export async function analisar({
  banco,
  loja,
  pastaDosRelatorios,
  aoAvancar,
}: Opcoes) {
  const { hoje, produtos, dias, diasDoProduto, cadastro } =
    await carregarDados(banco);
  const analise = await banco.analise.create({
    data: { dataDeReferencia: hoje },
  });

  try {
    const nomeDaPasta = pastaDaAnalise(analise);
    const pasta = join(pastaDosRelatorios, nomeDaPasta);
    const robo = await testarLoja(
      loja,
      join(pasta, "provas"),
      cadastro,
      aoAvancar,
    );
    const diagnosticos = diagnosticar(produtos, hoje, robo);
    const dados: DadosDaAnalise = {
      hoje,
      produtos,
      dias,
      diasDoProduto,
      nomes: new Map(produtos.map((p) => [p.slug, p.nome])),
      robo,
      diagnosticos,
      plano: montarPlano(robo.erros, diagnosticos, hoje),
    };
    const painel = montarPainel(
      dados,
      new URL(loja).origin,
      analise.inicio,
      await lerAnteriores(banco, analise.id),
    );

    const pagina = join(pasta, "index.html");
    await mkdir(pasta, { recursive: true });
    await Promise.all([
      writeFile(pagina, escreverPagina(painel)),
      writeFile(join(pasta, "painel.json"), JSON.stringify(painel)),
      copyFile(ARQUIVO_DA_FONTE, join(pasta, "fonte.woff2")),
    ]);
    await guardarAnalise(banco, analise.id, dados);
    return { ...dados, id: analise.id, pagina, nomeDaPasta, painel };
  } catch (erro) {
    await banco.analise.update({
      where: { id: analise.id },
      data: { situacao: "falhou", fim: new Date() },
    });
    throw erro;
  }
}

/** As últimas análises concluídas, da mais antiga para a mais nova. */
async function lerAnteriores(
  banco: PrismaClient,
  antesDe: number,
): Promise<AnaliseAnterior[]> {
  const analises = await banco.analise.findMany({
    where: { situacao: "concluida", id: { lt: antesDe } },
    orderBy: { id: "desc" },
    take: 10,
    include: {
      erros: { include: { produto: { select: { slug: true, nome: true } } } },
      diagnosticos: { select: { valorParadoCentavos: true } },
    },
  });
  return analises.toReversed().map((a) => ({
    feitaEm: a.inicio.toISOString(),
    valorParadoCentavos: a.diagnosticos.reduce(
      (soma, d) => soma + d.valorParadoCentavos,
      0,
    ),
    parados: a.diagnosticos.length,
    graves: a.erros.filter((e) => e.gravidade === "grave").length,
    erros: a.erros.length,
    chavesDosErros: a.erros.map((e) => ({
      chave: chaveDoErro({ ...e, produto: e.produto?.slug ?? null }),
      texto: `${e.produto?.nome ?? "Loja toda"}: ${e.descricao}`,
    })),
  }));
}

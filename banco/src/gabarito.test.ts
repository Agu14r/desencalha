// Confere o gabarito refazendo as contas das regras de negócio a partir dos
// dados inventados. Se alguém mudar um produto e a resposta certa mudar junto,
// estes testes avisam.
import { describe, expect, test } from "vitest";
import { DATA_DE_REFERENCIA } from "./dados/data-de-referencia.ts";
import { metricasDoProduto } from "./dados/metricas.ts";
import { categorias } from "./dados/produtos.ts";
import { parados, pegadinhas, type Etapa, type Pista } from "./gabarito.ts";

const PRODUTOS_POR_PAGINA = 4;
const UM_DIA = 24 * 60 * 60 * 1000;

const soma = (numeros: number[]) => numeros.reduce((a, b) => a + b, 0);
const mediana = (numeros: number[]) => {
  const ordem = numeros.toSorted((a, b) => a - b);
  const meio = Math.floor(ordem.length / 2);
  return ordem.length % 2
    ? ordem[meio]!
    : (ordem[meio - 1]! + ordem[meio]!) / 2;
};

const produtos = categorias.flatMap((categoria) => {
  const maisNovos = categoria.produtos.toSorted(
    (a, b) => b.entrouEm.getTime() - a.entrouEm.getTime(),
  );
  return categoria.produtos.map((produto) => {
    const metricas = metricasDoProduto(produto.slug);
    const ultimos30 = metricas.slice(-30);
    const total = (campo: "visitas" | "carrinhos" | "vendas") =>
      soma(ultimos30.map((m) => m[campo]));
    const inicio = Math.max(
      metricas.findLast((m) => m.vendas > 0)?.dia.getTime() ?? 0,
      produto.entrouEm.getTime(),
      produto.voltouAoEstoqueEm?.getTime() ?? 0,
    );
    return {
      ...produto,
      categoria: categoria.slug,
      pagina: Math.floor(maisNovos.indexOf(produto) / PRODUTOS_POR_PAGINA) + 1,
      unidades: soma(Object.values(produto.estoque)),
      visitas: total("visitas"),
      carrinhos: total("carrinhos"),
      vendas: total("vendas"),
      taxaDeCarrinho: total("carrinhos") / total("visitas"),
      diasParado: (DATA_DE_REFERENCIA.getTime() - inicio) / UM_DIA,
    };
  });
});
type Produto = (typeof produtos)[number];

const buscar = (slug: string) => {
  const produto = produtos.find((p) => p.slug === slug);
  if (!produto) throw new Error(`"${slug}" não existe na loja.`);
  return produto;
};

const comparaveis = (produto: Produto) =>
  produtos.filter(
    (outro) =>
      outro.slug !== produto.slug &&
      outro.categoria === produto.categoria &&
      outro.vendas >= 5 &&
      outro.precoCentavos >= produto.precoCentavos / 2 &&
      outro.precoCentavos <= produto.precoCentavos * 2,
  );

function acharEtapa(produto: Produto): Etapa | null {
  const outros = comparaveis(produto);
  if (outros.length < 3) return null;
  const visitas = mediana(outros.map((o) => o.visitas));
  if (visitas < 100) return null;
  if (produto.visitas < visitas / 2) return "visita";
  if (produto.visitas < 100) return null;
  const taxa = mediana(outros.map((o) => o.taxaDeCarrinho));
  if (produto.taxaDeCarrinho < taxa / 2) return "carrinho";
  return produto.carrinhos >= 10 ? "compra" : null;
}

function acharPistas(produto: Produto, etapa: Etapa): Pista[] {
  const outros = comparaveis(produto);
  const tamanhos = Object.values(produto.estoque);
  const temTamanho = !("Único" in produto.estoque);
  // Cada etapa segue a ordem de importância do documento.
  const possiveis: Record<Etapa, [Pista, boolean][]> = {
    visita: [["fora-da-primeira-pagina", produto.pagina > 1]],
    carrinho: [
      [
        "poucos-tamanhos",
        tamanhos.filter((n) => n > 0).length < tamanhos.length / 2,
      ],
      [
        "poucas-fotos",
        produto.quantidadeFotos <
          mediana(outros.map((o) => o.quantidadeFotos)) / 2,
      ],
      [
        "preco-alto",
        produto.precoCentavos >
          mediana(outros.map((o) => o.precoCentavos)) * 1.15,
      ],
      ["sem-tabela-de-medidas", temTamanho && !produto.tabelaMedidas],
      [
        "descricao-curta",
        produto.descricao.length <
          mediana(outros.map((o) => o.descricao.length)) / 2,
      ],
    ],
    compra: [
      ["frete-caro", produto.freteCentavos > produto.precoCentavos * 0.2],
      [
        "entrega-demorada",
        produto.prazoEntregaDias >=
          mediana(outros.map((o) => o.prazoEntregaDias)) * 1.5,
      ],
    ],
  };
  return possiveis[etapa].filter(([, achou]) => achou).map(([pista]) => pista);
}

test("os parados são exatamente os do gabarito, do maior para o menor valor", () => {
  const encontrados = produtos
    .filter((p) => p.unidades > 0 && p.diasParado >= 30)
    .map((p) => ({
      slug: p.slug,
      diasParado: p.diasParado,
      valorParadoCentavos: p.unidades * p.custoCentavos,
    }))
    .toSorted((a, b) => b.valorParadoCentavos - a.valorParadoCentavos);

  expect(encontrados).toEqual(
    parados.map(({ slug, diasParado, valorParadoCentavos }) => ({
      slug,
      diasParado,
      valorParadoCentavos,
    })),
  );
});

test("as pegadinhas são todos os outros produtos sem venda em 30 dias", () => {
  const slugsParados = parados.map((p) => p.slug);
  const semVenda = produtos
    .filter((p) => p.vendas === 0 && !slugsParados.includes(p.slug))
    .map((p) => p.slug);
  expect(pegadinhas.map((p) => p.slug).toSorted()).toEqual(semVenda.toSorted());
});

describe.each(parados)("$slug", (resposta) => {
  const produto = buscar(resposta.slug);

  test("a etapa e as pistas batem com as regras", () => {
    const etapa = acharEtapa(produto);
    expect(etapa).toBe(resposta.diagnostico?.etapa ?? null);
    if (etapa) {
      expect(acharPistas(produto, etapa)).toEqual(resposta.diagnostico?.pistas);
    }
  });

  test("a confiança bate com as regras", () => {
    if (!resposta.diagnostico) return;
    const { pistas, confianca } = resposta.diagnostico;
    const umaSo = comparaveis(produto).length >= 4 ? "alta" : "media";
    const esperada = { 1: umaSo, 2: "media" }[pistas.length] ?? "baixa";
    expect(confianca).toBe(esperada);
  });

  test("só sugere preço quando o preço é uma pista, dentro dos limites", () => {
    const precoAlto = resposta.diagnostico?.pistas.includes("preco-alto");
    const alvo = mediana(comparaveis(produto).map((o) => o.precoCentavos));
    const sugerido = Math.max(
      alvo,
      Math.ceil(produto.precoCentavos * 0.7),
      produto.custoCentavos,
    );
    expect(resposta.precoSugeridoCentavos).toBe(
      precoAlto ? sugerido : undefined,
    );
  });
});

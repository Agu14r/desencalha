import { expect, test } from "vitest";
import { estimarFaturamento, type Painel } from "./dados.ts";
import {
  acharQuedas,
  concluirGestao,
  escolherPrioridades,
  escreverGestao,
  relatorioDeGestao,
} from "./relatorio-de-gestao.ts";

const totais = (vendas: number) => ({ visitas: 1000, carrinhos: 50, vendas });
const produto = (
  nome: string,
  antes: number | null,
  vendas: number,
  situacao = "vendendo",
) => ({
  situacao,
  slug: nome,
  nome,
  vendas,
  antes: antes === null ? null : totais(antes),
  valorEmEstoqueCentavos: 100000,
});
const acao = (quando: string, fazer: string, origem: string) => ({
  quando,
  fazer,
  origem,
  lugar: origem.slice(1),
  setor: quando === "semana" ? "conteudo" : null,
});
const painel = {
  feitaEm: "2026-12-23T12:00:00.000Z",
  hoje: "2026-12-01T00:00:00.000Z",
  graves: 1,
  erros: 2,
  parados: 1,
  valorParadoCentavos: 100000,
  periodo: { atual: totais(80), anterior: totais(100) },
  faturamentoCentavos: { atual: 900000, anterior: 1000000 },
  vendasPorSemana: [],
  historico: [],
  listaDeErros: [],
  produtos: [
    produto("vestido", 10, 0, "esgotado"),
    produto("tenis", 5, 9),
    produto("bolsa", 9, 6),
    produto("mochila", 9, 7),
    produto("nova", null, 0),
  ],
  plano: [
    acao("agora", "Conserte o frete", "#erro-1"),
    acao("semana", "Adicione fotos", "#vestido"),
    acao("semana", "Coloque as medidas", "#vestido"),
    acao("depois", "Corrija o link", "#erro-2"),
  ],
} as unknown as Painel;

test("a conclusão junta as vendas com o maior problema", () => {
  expect(concluirGestao(painel)).toBe(
    "O mês vendeu menos que o anterior, e 1 erro estraga a compra",
  );
  expect(concluirGestao({ ...painel, graves: 0 })).toMatch(
    /, e R\$\s1\.000,00 estão parados no estoque$/,
  );
  expect(concluirGestao({ ...painel, graves: 0, parados: 0 })).toMatch(
    /, e nada estraga a compra$/,
  );
});

test("cada produto ocupa um lugar só, e o que pode esperar fica de fora", () => {
  expect(escolherPrioridades(painel).map((x) => [x.fazer, x.quem])).toEqual([
    ["Conserte o frete", "Desenvolvimento"],
    ["Adicione fotos", "Conteúdo"],
  ]);
});

test("só mostra quem perdeu vendas, da maior queda para a menor", () => {
  expect(acharQuedas(painel)).toEqual([
    { nome: "vestido", antes: 10, agora: 0, esgotado: true },
    { nome: "bolsa", antes: 9, agora: 6, esgotado: false },
  ]);
});

test("o resumo copiado traz os números e quem resolve", () => {
  const texto = escreverGestao(painel);
  expect(texto).toContain(
    "80 vendas em 30 dias, 20% a menos que nos 30 dias anteriores",
  );
  expect(texto).toMatch(/R\$\s9\.000,00 de faturamento estimado, 10% a menos/);
  expect(texto).toContain("O faturamento é uma estimativa");
  expect(texto).toContain("Quem resolve: Desenvolvimento");
  expect(texto).toContain("vestido, de 10 para 0, porque está esgotado; bolsa");
});

test("o faturamento separa os dois períodos e aceita produto recém-chegado", () => {
  const dias = (quantos: number, vendas: (i: number) => number) =>
    Array.from({ length: quantos }, (_, i) => ({
      dia: new Date(0),
      visitas: 0,
      carrinhos: 0,
      vendas: vendas(i),
    }));
  expect(
    estimarFaturamento(
      [
        { slug: "antigo", precoCentavos: 1000 },
        { slug: "novo", precoCentavos: 500 },
        { slug: "sem-numeros", precoCentavos: 900 },
      ],
      new Map([
        // Uma venda por dia no primeiro período e duas no segundo.
        ["antigo", dias(60, (i) => (i < 30 ? 1 : 2))],
        ["novo", dias(8, () => 1)],
      ]),
    ),
  ).toEqual({ atual: 64000, anterior: 30000 });
});

test("uma loja nova e sem problemas não quebra a folha", () => {
  const zero = { visitas: 0, carrinhos: 0, vendas: 0 };
  const { texto } = relatorioDeGestao({
    ...painel,
    graves: 0,
    erros: 0,
    parados: 0,
    valorParadoCentavos: 0,
    periodo: { atual: zero, anterior: zero },
    faturamentoCentavos: { atual: 0, anterior: 0 },
    produtos: [],
    plano: [],
  });
  expect(texto).not.toMatch(/NaN|undefined|Infinity/);
  expect(texto).toContain("Nenhum setor tem trabalho pendente");
});

import { expect, test } from "vitest";
import type { Painel, ProdutoDoPainel } from "./dados.ts";
import {
  dizerDiferenca,
  escreverPlanilha,
  escreverProduto,
  juntarProdutos,
  relatorioDeProdutos,
} from "./relatorio-de-produtos.ts";

const comparar = (nome: string, dele: number, deles: number) => ({
  nome,
  dele,
  deles,
  textoDele: String(dele),
  textoDeles: String(deles),
  destaque: false,
});
const vestido = {
  slug: "vestido-azul",
  nome: "Vestido azul",
  categoria: "vestidos",
  foto: null,
  valorEmEstoqueCentavos: 230050,
  estoque: 46,
  diasSemVender: 45,
  carrinhos: 2,
  vendas: 0,
  diagnostico: {
    causa: "Poucas fotos",
    explicacao: "Quase ninguém põe no carrinho.",
    confianca: "média",
    comparacao: [
      comparar("Preço", 12900, 11900),
      comparar("Vão para o carrinho", 0.00625, 0.0613),
    ],
    comparadoCom: ["Vestido floral"],
  },
} as unknown as ProdutoDoPainel;
const tenis = {
  ...vestido,
  slug: "tenis-de-lona",
  nome: '=Tênis "de lona"',
  diagnostico: null,
};
const acao = (setor: string | null, fazer: string, origem: string) => ({
  setor,
  fazer,
  origem,
  porque: "Uma foto não carrega. Sem ver, ninguém compra.",
  conferirEm: null,
});
const painel = {
  loja: "http://localhost:3000",
  feitaEm: "2026-12-23T12:00:00.000Z",
  hoje: "2026-12-01T00:00:00.000Z",
  parados: 1,
  valorParadoCentavos: 230050,
  produtos: [vestido, tenis],
  listaDeErros: [{ id: 5, produto: "tenis-de-lona" }],
  plano: [
    acao("conteudo", "Adicione 4 fotos", "#vestido-azul"),
    acao("comercial", "Baixe o preço", "#vestido-azul"),
    acao(null, "Conserte o frete", "#erro-2"),
    acao("conteudo", "Troque a foto", "#erro-5"),
  ],
} as unknown as Painel;
const itens = juntarProdutos(painel);

test("junta as ações por produto e deixa de fora o que é do desenvolvimento", () => {
  expect(
    itens.map(({ produto, acoes }) => [
      produto.slug,
      acoes.map((a) => a.fazer),
    ]),
  ).toEqual([
    ["vestido-azul", ["Adicione 4 fotos", "Baixe o preço"]],
    ["tenis-de-lona", ["Troque a foto"]],
  ]);
});

test("o texto de um setor não leva as ações do outro", () => {
  const todas = escreverProduto(itens[0]!, painel);
  expect(todas).toContain("- Conteúdo: Adicione 4 fotos.");
  expect(todas).toContain("- Comercial: Baixe o preço.");
  expect(todas).toContain("Comparado com: Vestido floral");
  // A causa já está no título, então o motivo não a repete.
  expect(escreverProduto(itens[1]!, painel)).toContain(
    "- Conteúdo: Troque a foto. Sem ver, ninguém compra.",
  );
  const soConteudo = escreverProduto(itens[0]!, painel, "conteudo");
  expect(soConteudo).toContain("Adicione 4 fotos");
  expect(soConteudo).not.toContain("Baixe o preço");
});

test("a planilha abre no Excel em português e não vira conta", () => {
  const [cabecalho, primeira, segunda, ...resto] =
    escreverPlanilha(itens).split("\r\n");
  expect(resto).toEqual([]);
  expect(cabecalho).toContain('"Preço (R$)";"Preço dos parecidos (R$)"');
  expect(cabecalho).toContain('"Vão para o carrinho (%)"');
  expect(primeira).toContain(";2300,5;46;45;2;0;129;119;0,63;6,13");
  // Quem não está parado não soma dinheiro parado.
  expect(segunda).toContain(`"'=Tênis ""de lona"""`);
  expect(segunda).toContain(';0;46;45;2;0;"";"";"";""');
});

test("a diferença diz para que lado e aceita comparar com zero", () => {
  expect(dizerDiferenca(comparar("", 1, 5))).toBe("80% a menos");
  expect(dizerDiferenca(comparar("", 8, 5))).toBe("60% a mais");
  expect(dizerDiferenca(comparar("", 5, 5))).toBe("igual");
  expect(dizerDiferenca(comparar("", 5, 0))).toBe("");
});

test("sem nada a fazer, não há o que copiar nem baixar", () => {
  const { texto } = relatorioDeProdutos({ ...painel, plano: [], parados: 0 });
  expect(texto).toContain("Nenhum produto para melhorar");
  expect(texto).not.toMatch(/data-(copiar|planilha|imprimir|setor=)/);
});

import { describe, expect, test } from "vitest";
import type { ErroEncontrado } from "../robo/tipos.ts";
import type { Diagnostico } from "../vendas/diagnostico.ts";
import type { ProdutoDaLoja } from "../vendas/tipos.ts";
import { montarPlano } from "./montar.ts";
import { explicarDiagnostico, passoDaPista } from "./textos.ts";

const HOJE = new Date("2026-12-01");
/** O Intl usa um espaço que não quebra a linha entre "R$" e o número. */
const simples = (texto: string) => texto.replace(/\s/g, " ");

const erro = (mudancas: Partial<ErroEncontrado>): ErroEncontrado => ({
  chave: "a",
  tipo: "tamanho-nao-seleciona",
  gravidade: "grave",
  situacao: "confirmado",
  descricao: "O tamanho M não seleciona",
  pagina: "/",
  produto: null,
  telas: ["computador"],
  vezes: 3,
  prova: "a.webm",
  tecnico: { passos: [], esperado: "", aconteceu: "", dados: [] },
  ...mudancas,
});
const diagnostico = (mudancas: Partial<Diagnostico> = {}): Diagnostico => ({
  produto: {
    slug: "vestido-azul",
    nome: "Vestido azul",
    precoCentavos: 12900,
    custoCentavos: 5000,
    visitas: 320,
    carrinhos: 2,
    fotos: 1,
    estoque: [1, 1, 1],
  } as ProdutoDaLoja,
  diasParado: 45,
  valorParadoCentavos: 230000,
  resultado: { etapa: "carrinho", falta: null },
  parecidos: {
    quantidade: 3,
    nomes: [],
    visitas: 290,
    taxaDeCarrinho: 0.06,
    precoCentavos: 11900,
    freteCentavos: 1500,
    prazoEntregaDias: 5,
    fotos: 5,
    letrasNaDescricao: 130,
  },
  erroGrave: null,
  pistas: ["poucas-fotos", "sem-tabela-de-medidas"],
  causa: "poucas-fotos",
  confianca: "media",
  precoSugeridoCentavos: null,
  ...mudancas,
});

describe("montarPlano", () => {
  test("segue a ordem: graves, parados, médios e leves", () => {
    const plano = montarPlano(
      [
        erro({ gravidade: "leve", tipo: "erro-de-codigo" }),
        erro({ gravidade: "medio", tipo: "foto-quebrada" }),
        erro({}),
      ],
      [diagnostico()],
      HOJE,
    );
    expect(plano.map((a) => a.origem.erro?.gravidade ?? "parado")).toEqual([
      "grave",
      "parado",
      "parado",
      "medio",
      "leve",
    ]);
    expect(plano.map((a) => a.prioridade)).toEqual([1, 2, 3, 4, 5]);
  });

  test("entre os graves, o que afeta mais produtos vem primeiro", () => {
    const plano = montarPlano(
      [
        erro({ chave: "1", tipo: "botao-escondido" }),
        erro({ chave: "2", tipo: "frete-com-erro" }),
        erro({ chave: "3", tipo: "frete-com-erro" }),
      ],
      [],
      HOJE,
    );
    expect(plano.map((a) => a.origem.erro?.chave)).toEqual(["2", "3", "1"]);
  });

  test("parado se confere em 14 dias, e erro, rodando de novo", () => {
    const plano = montarPlano([erro({})], [diagnostico()], HOJE);
    expect(plano[0]?.conferirEm).toBeNull();
    expect(plano[1]?.conferirEm).toEqual(new Date("2026-12-15"));
  });

  test("todo parado tem uma ação, mesmo sem pistas ou sem dados", () => {
    const semPista = diagnostico({ pistas: [], causa: "nao-identificada" });
    const semDados = diagnostico({
      pistas: [],
      causa: "dados-insuficientes",
      confianca: null,
      resultado: { etapa: null, falta: "poucos-parecidos" },
    });
    expect(montarPlano([], [semPista, semDados], HOJE)).toHaveLength(2);
  });

  test("com erro grave, consertar vem antes das outras mudanças", () => {
    const plano = montarPlano([], [diagnostico({ erroGrave: erro({}) })], HOJE);
    expect(plano[0]?.oQueFazer).toContain("Depois do conserto");
    expect(plano).toHaveLength(3);
  });
});

test("os textos usam os números do produto", () => {
  expect(passoDaPista("poucas-fotos", diagnostico())).toEqual({
    fazer: "Adicione 4 fotos, incluindo uma do produto em uso",
    porque: "O produto tem 1 foto, e os parecidos que vendem têm 5.",
  });
  expect(simples(explicarDiagnostico(diagnostico()))).toBe(
    "As pessoas veem o produto, mas não o colocam no carrinho. De 320 visitas, 0,6% foram para o carrinho, contra 6% dos parecidos.",
  );
});

test("sem espaço para baixar, o relatório diz isso e não sugere preço", () => {
  const { fazer, porque } = passoDaPista("preco-alto", diagnostico());
  expect(fazer).not.toContain("R$");
  expect(porque).toContain("O custo não deixa baixar o preço");
});

import { describe, expect, test } from "vitest";
import {
  concluirSemanas,
  contarOCaminho,
  emCadaCem,
  oQueMudou,
} from "./conclusoes.ts";
import { juntarEmSemanas } from "./dados.ts";

test("juntarEmSemanas usa semanas completas, da mais antiga para a mais nova", () => {
  const dias = Array.from({ length: 16 }, (_, i) => ({
    dia: new Date(Date.UTC(2026, 10, i + 1)),
    visitas: 0,
    carrinhos: 0,
    vendas: 1,
  }));
  expect(juntarEmSemanas(dias)).toEqual([
    { inicio: "2026-11-03T00:00:00.000Z", ...totais(0, 0, 7) },
    { inicio: "2026-11-10T00:00:00.000Z", ...totais(0, 0, 7) },
  ]);
});

const totais = (visitas: number, carrinhos: number, vendas: number) => ({
  visitas,
  carrinhos,
  vendas,
});

describe("de cada 100 visitas", () => {
  test("arredonda para pessoas inteiras", () => {
    expect(emCadaCem(totais(5037, 284, 102))).toEqual({
      carrinhos: 6,
      vendas: 2,
    });
    expect(contarOCaminho(totais(5037, 284, 102))).toBe(
      "De cada 100 visitas, 6 vão para o carrinho e 2 viram venda",
    );
  });

  test("não chama de zero o que é pouco", () => {
    expect(contarOCaminho(totais(1000, 30, 3))).toBe(
      "De cada 100 visitas, 3 vão para o carrinho e menos de 1 vira venda",
    );
  });

  test("usa o singular e aceita uma loja sem visitas", () => {
    expect(contarOCaminho(totais(100, 1, 0))).toBe(
      "De cada 100 visitas, 1 vai para o carrinho e nenhuma vira venda",
    );
    expect(contarOCaminho(totais(0, 0, 0))).toBe(
      "Ninguém visitou a loja nos últimos 30 dias",
    );
  });
});

describe("a conclusão das semanas", () => {
  const semanas = (...vendas: number[]) =>
    vendas.map((v) => ({
      inicio: "2026-11-03T00:00:00.000Z",
      ...totais(0, 0, v),
    }));

  test("compara a última com a média das outras", () => {
    expect(concluirSemanas(semanas(20, 20, 25)).frase).toBe(
      "A última semana vendeu 25% a mais que a média",
    );
    expect(concluirSemanas(semanas(20, 20, 10)).frase).toBe(
      "A última semana vendeu 50% a menos que a média",
    );
  });

  test("uma diferença pequena não vira notícia", () => {
    expect(concluirSemanas(semanas(100, 100, 103)).frase).toBe(
      "A última semana vendeu o mesmo de sempre",
    );
  });

  test("com uma semana só, não compara", () => {
    expect(concluirSemanas(semanas(9))).toEqual({
      frase: "Vendas por semana",
      media: null,
    });
  });
});

test("a conclusão desde a última análise diz só o que mudou", () => {
  const antes = {
    feitaEm: "2026-12-01T10:00:00.000Z",
    valorParadoCentavos: 100000,
    parados: 3,
    graves: 1,
    erros: 4,
  };
  expect(oQueMudou(antes, antes)).toEqual([]);
  expect(
    oQueMudou(antes, { ...antes, erros: 2, valorParadoCentavos: 150000 }),
  ).toEqual([
    { texto: "2 erros a menos na loja", melhorou: true },
    { texto: "R$\u00a0500,00 a mais parados no estoque", melhorou: false },
  ]);
});

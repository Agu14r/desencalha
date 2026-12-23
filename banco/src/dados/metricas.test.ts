import { describe, expect, test } from "vitest";
import { diasAntes } from "./data-de-referencia.ts";
import { distribuir, historico, metricasDoProduto } from "./metricas.ts";
import { categorias } from "./produtos.ts";

const produtos = categorias.flatMap((categoria) => categoria.produtos);
const soma = (numeros: number[]) => numeros.reduce((a, b) => a + b, 0);

test("todo produto tem histórico, e não sobra histórico sem produto", () => {
  expect(Object.keys(historico).sort()).toEqual(
    produtos.map((p) => p.slug).sort(),
  );
});

describe("distribuir", () => {
  test("não perde nem cria unidades", () => {
    expect(soma(distribuir(100, [1.4, 0.9, 0.8]))).toBe(100);
    expect(soma(distribuir(2, [1, 1, 1, 1, 1]))).toBe(2);
  });

  test("não dá nada a quem tem peso zero", () => {
    expect(distribuir(6, [1, 0, 2, 0])).toEqual([2, 0, 4, 0]);
  });
});

describe.each(produtos)("$nome", ({ slug, entrouEm, estoque }) => {
  const metricas = metricasDoProduto(slug);

  test("os dias somam os totais do histórico", () => {
    for (const campo of ["visitas", "carrinhos", "vendas"] as const) {
      expect(soma(metricas.map((m) => m[campo]))).toBe(
        soma((historico[slug] ?? []).map((p) => p[campo])),
      );
    }
  });

  test("tem um registro por dia, sem buracos, até ontem", () => {
    const esperado = metricas.map((_, i) => diasAntes(metricas.length - i));
    expect(metricas.map((m) => m.dia)).toEqual(esperado);
  });

  test("não tem números de antes de entrar na loja", () => {
    expect(metricas[0]!.dia >= entrouEm).toBe(true);
  });

  test("nenhum dia tem mais vendas que carrinhos, nem carrinhos que visitas", () => {
    for (const { visitas, carrinhos, vendas } of metricas) {
      expect(vendas).toBeLessThanOrEqual(carrinhos);
      expect(carrinhos).toBeLessThanOrEqual(visitas);
    }
  });

  test("esgotado não vai para o carrinho nos últimos 30 dias", () => {
    if (soma(Object.values(estoque)) > 0) return;
    expect(soma(metricas.slice(-30).map((m) => m.carrinhos))).toBe(0);
  });
});

test.each([
  ["vestido-azul", 45],
  ["camiseta-estampada-sol", 52],
  ["tenis-plataforma", 38],
  ["bolsa-de-palha", 60],
  ["pochete-esportiva", 41],
])("a última venda de %s foi há %i dias", (slug, dias) => {
  const ultima = metricasDoProduto(slug).findLast((m) => m.vendas > 0);
  expect(ultima?.dia).toEqual(diasAntes(dias));
});

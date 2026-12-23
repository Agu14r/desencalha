import { readdirSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { DATA_DE_REFERENCIA, diasAntes } from "./data-de-referencia.ts";
import { categorias } from "./produtos.ts";

const produtos = categorias.flatMap((categoria) => categoria.produtos);

test("a loja tem 4 categorias com 5 produtos cada", () => {
  expect(categorias.map((c) => c.produtos.length)).toEqual([5, 5, 5, 5]);
});

test("nenhum endereço se repete", () => {
  expect(new Set(produtos.map((p) => p.slug)).size).toBe(produtos.length);
});

test("diasAntes conta a partir da data de referência", () => {
  expect(diasAntes(30).toISOString()).toBe("2026-11-01T00:00:00.000Z");
});

test("cada foto anunciada existe, e não sobra nenhuma", () => {
  const anunciadas = produtos.flatMap(({ slug, quantidadeFotos }) =>
    Array.from({ length: quantidadeFotos }, (_, i) => `${slug}-${i + 1}.webp`),
  );
  const pasta = new URL("../../fotos/", import.meta.url);
  const existentes = readdirSync(pasta).filter((f) => f.endsWith(".webp"));
  expect(existentes.sort()).toEqual(anunciadas.sort());
});

describe.each(produtos)("$nome", (produto) => {
  test("custa mais do que o vendedor pagou", () => {
    expect(produto.precoCentavos).toBeGreaterThan(produto.custoCentavos);
  });

  test("tem de 1 a 5 fotos", () => {
    expect(produto.quantidadeFotos).toBeGreaterThanOrEqual(1);
    expect(produto.quantidadeFotos).toBeLessThanOrEqual(5);
  });

  test("tem pelo menos um tamanho e datas possíveis", () => {
    expect(Object.keys(produto.estoque).length).toBeGreaterThan(0);
    expect(produto.entrouEm < DATA_DE_REFERENCIA).toBe(true);
    if (produto.voltouAoEstoqueEm) {
      expect(produto.voltouAoEstoqueEm > produto.entrouEm).toBe(true);
    }
  });
});

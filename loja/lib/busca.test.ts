import { describe, expect, test } from "vitest";
import { categorias } from "../../banco/src/dados/produtos.ts";
import { combina, lerBusca } from "./busca.ts";

test.each([
  ["Tênis de corrida", "tenis"],
  ["Tênis de corrida", "TÊNIS"],
  ["Tênis de corrida", "corrida tenis"],
  ["Camiseta preta lisa", "camisetas pretas"],
  ["Vestido floral", "flor"],
])('"%s" aparece para "%s"', (nome, busca) => {
  expect(combina(nome, busca)).toBe(true);
});

test.each([
  ["Vestido azul", "vestido verde"],
  ["Vestido azul", ""],
  ["Vestido azul", "   "],
  ["Vestido azul", "%"],
])('"%s" não aparece para "%s"', (nome, busca) => {
  expect(combina(nome, busca)).toBe(false);
});

describe("lerBusca", () => {
  test("arruma os espaços", () => {
    expect(lerBusca("  vestido   azul ")).toBe("vestido azul");
  });

  test("ignora busca vazia ou repetida no endereço", () => {
    expect(lerBusca(undefined)).toBe("");
    expect(lerBusca(["a", "b"])).toBe("");
  });

  test("corta textos longos demais", () => {
    expect(lerBusca("a".repeat(500))).toHaveLength(80);
  });
});

test("todo produto aparece na busca pelo próprio nome", () => {
  for (const { nome } of categorias.flatMap((c) => c.produtos)) {
    expect(combina(nome, nome)).toBe(true);
  }
});

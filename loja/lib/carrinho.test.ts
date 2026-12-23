import { describe, expect, test } from "vitest";
import {
  definirQuantidade,
  escreverCarrinho,
  lerCarrinho,
  lerInteiro,
  limitePorItem,
  quantidadeDe,
} from "./carrinho.ts";

const itens = [
  { variacaoId: 12, quantidade: 2 },
  { variacaoId: 15, quantidade: 1 },
];

test("o que é escrito no cookie é lido igual", () => {
  expect(escreverCarrinho(itens)).toBe("12:2,15:1");
  expect(lerCarrinho("12:2,15:1")).toEqual(itens);
});

describe("lerCarrinho", () => {
  test.each([undefined, "", "abc", "12", "12:0", "12:-1", "12:1:3", "0:1"])(
    "ignora %j",
    (texto) => {
      expect(lerCarrinho(texto)).toEqual([]);
    },
  );

  test("aproveita a parte boa de um cookie estragado", () => {
    expect(lerCarrinho("lixo,12:2")).toEqual([
      { variacaoId: 12, quantidade: 2 },
    ]);
  });

  test("limita a quantidade e não repete itens", () => {
    expect(lerCarrinho("12:999,12:3,15:999")).toEqual([
      { variacaoId: 12, quantidade: 3 },
      { variacaoId: 15, quantidade: 10 },
    ]);
  });
});

test("lerInteiro recusa números que não cabem no banco", () => {
  expect(lerInteiro("2147483647")).toBe(2147483647);
  expect(lerInteiro("2147483648")).toBeNull();
});

test("limitePorItem respeita o estoque e o máximo da loja", () => {
  expect(limitePorItem(3)).toBe(3);
  expect(limitePorItem(50)).toBe(10);
  expect(limitePorItem(0)).toBe(0);
});

describe("definirQuantidade", () => {
  test("acrescenta um item novo no fim", () => {
    expect(definirQuantidade(itens, 20, 1)).toEqual([
      ...itens,
      { variacaoId: 20, quantidade: 1 },
    ]);
  });

  test("muda um item sem trocar a ordem", () => {
    const mudados = definirQuantidade(itens, 12, 5);
    expect(mudados.map((i) => i.variacaoId)).toEqual([12, 15]);
    expect(quantidadeDe(mudados, 12)).toBe(5);
  });

  test("tira o item quando a quantidade é zero", () => {
    expect(definirQuantidade(itens, 12, 0)).toEqual([itens[1]]);
  });
});

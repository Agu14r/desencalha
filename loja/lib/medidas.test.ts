import { expect, test } from "vitest";
import { categorias } from "../../banco/src/dados/produtos.ts";
import { lerMedidas } from "./medidas.ts";

test("lê várias medidas por tamanho", () => {
  expect(
    lerMedidas("P: busto 88 cm, cintura 70 cm | M: busto 94 cm, cintura 76 cm"),
  ).toEqual({
    colunas: ["Busto", "Cintura"],
    linhas: [
      { tamanho: "P", valores: ["88 cm", "70 cm"] },
      { tamanho: "M", valores: ["94 cm", "76 cm"] },
    ],
  });
});

test("lê medida sem nome e com vírgula", () => {
  expect(lerMedidas("37: 24,5 cm | 38: 25 cm")).toEqual({
    colunas: ["Comprimento"],
    linhas: [
      { tamanho: "37", valores: ["24,5 cm"] },
      { tamanho: "38", valores: ["25 cm"] },
    ],
  });
});

test("toda tabela da loja cobre todos os tamanhos, sem célula vazia", () => {
  for (const produto of categorias.flatMap((c) => c.produtos)) {
    if (!produto.tabelaMedidas) continue;
    const { colunas, linhas } = lerMedidas(produto.tabelaMedidas);
    expect(linhas.map((l) => l.tamanho)).toEqual(Object.keys(produto.estoque));
    for (const { valores } of linhas) {
      expect(valores).toHaveLength(colunas.length);
      expect(valores.every((valor) => /^\d/.test(valor))).toBe(true);
    }
  }
});

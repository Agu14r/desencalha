import { describe, expect, test } from "vitest";
import {
  acharTextoEstranho,
  compararCategoria,
  compararEstoque,
  compararMedidas,
  type Cadastro,
} from "./cadastro.ts";

describe("compararEstoque", () => {
  const estoque = new Map([
    ["P", 3],
    ["M", 0],
  ]);
  const comparar = (P: boolean, M: boolean, aVenda = true) =>
    compararEstoque(
      estoque,
      new Map([
        ["P", P],
        ["M", M],
      ]),
      aVenda,
    );

  test("a página igual ao estoque não é erro", () => {
    expect(comparar(true, false)).toBeNull();
  });
  test("tudo esgotado, com peças guardadas", () => {
    expect(comparar(false, false, false)).toBe(
      "O produto aparece esgotado, mas tem 3 peças no estoque",
    );
  });
  test("vende um tamanho que acabou", () => {
    expect(comparar(true, true)).toBe("O tamanho M está à venda sem estoque");
  });
  test("esconde um tamanho que existe", () => {
    const naLoja = new Map([["M", false]]);
    expect(
      compararEstoque(
        new Map([...estoque, ["G", 1]]),
        new Map([...naLoja, ["G", true]]),
        true,
      ),
    ).toBe("O tamanho P não aparece, mas tem 3 peças no estoque");
  });
  test("um produto sem tamanhos", () => {
    const unico = (n: number) => new Map([["Único", n]]);
    expect(compararEstoque(unico(2), new Map(), true)).toBeNull();
    expect(compararEstoque(unico(0), new Map(), false)).toBeNull();
    expect(compararEstoque(unico(1), new Map(), false)).toMatch(/tem 1 peça/);
    expect(compararEstoque(unico(0), new Map(), true)).toMatch(/sem estoque/);
  });
});

test("compara as medidas pelos números", () => {
  const medidas = "37: 24,5 cm | 38: 25 cm";
  const tabela = "Tamanho Comprimento\n37\t24,5 cm\n38\t25 cm";
  expect(compararMedidas(medidas, tabela)).toBeNull();
  expect(compararMedidas(null, null)).toBeNull();
  expect(compararMedidas(medidas, "P\t96 cm")).toMatch(/não é a do cadastro/);
  expect(compararMedidas(medidas, "Tamanho\n24,5 cm\n38 25 cm")).toMatch(
    /não mostra o tamanho 37/,
  );
  expect(compararMedidas(medidas, null)).toMatch(/não aparece/);
  expect(compararMedidas(null, tabela)).toMatch(/não está no cadastro/);
});

test("diz quem falta e quem sobra na categoria", () => {
  const produto = (categoria: string) => ({
    nome: "",
    descricao: "",
    medidas: null,
    nomeDaCategoria: "",
    freteCentavos: 0,
    prazoDias: 1,
    fotos: [],
    precoCentavos: 1,
    categoria,
    foto: null,
    estoque: new Map(),
  });
  const cadastro: Cadastro = new Map([
    ["azul", produto("vestidos")],
    ["verde", produto("vestidos")],
    ["mochila", produto("bolsas")],
  ]);
  expect(
    compararCategoria(cadastro, "vestidos", new Set(["azul", "mochila"])),
  ).toEqual([
    { slug: "verde", situacao: "falta" },
    { slug: "mochila", situacao: "sobra" },
  ]);
});

test("acha o texto que não era para aparecer, sem confundir palavras", () => {
  expect(acharTextoEstranho("Total\nR$ NaN")).toBe("R$ NaN");
  expect(acharTextoEstranho("Feito por undefined")).toBe("Feito por undefined");
  expect(acharTextoEstranho("Prazo nulo, sem nullidade")).toBeNull();
});

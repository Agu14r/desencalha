import { describe, expect, test } from "vitest";
import { formatarPreco } from "./formatos.ts";
import { contarPaginas, lerPagina } from "./paginacao.ts";

test("formatarPreco mostra reais e centavos", () => {
  // O Intl usa um espaço que não quebra a linha entre "R$" e o número.
  expect(formatarPreco(12900).replace(/\s/g, " ")).toBe("R$ 129,00");
  expect(formatarPreco(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
});

describe("lerPagina", () => {
  test("sem número, abre a primeira", () => {
    expect(lerPagina(undefined)).toBe(1);
  });

  test("lê um número válido", () => {
    expect(lerPagina("2")).toBe(2);
  });

  test.each(["0", "-1", "1.5", "abc", "", "02", "99999"])(
    'recusa "%s"',
    (valor) => {
      expect(lerPagina(valor)).toBeNull();
    },
  );

  test("recusa valor repetido no endereço", () => {
    expect(lerPagina(["1", "2"])).toBeNull();
  });
});

test.each([
  [0, 1],
  [4, 1],
  [5, 2],
])("%i produtos ocupam %i página(s)", (produtos, paginas) => {
  expect(contarPaginas(produtos)).toBe(paginas);
});

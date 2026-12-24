import { describe, expect, test } from "vitest";
import {
  acharForaDeOrdem,
  conferirTotal,
  lerReais,
  lerValorDe,
  semAcentos,
} from "./compra.ts";

test("lê valores em reais", () => {
  expect(lerReais("R$\u00a01.129,00 cada")).toBe(112900);
  expect(lerReais("Consulte o preço")).toBeNull();
});

test("lê o valor que vem depois do nome, e não o anterior", () => {
  const texto = "Total dos produtos R$ 80,00\nTotal com frete\nR$ 95,90";
  expect(lerValorDe(texto, /Total com frete/)).toBe(9590);
  expect(lerValorDe(texto, /Desconto/)).toBeNull();
});

describe("conferirTotal", () => {
  const conta = {
    produtos: [{ precoCentavos: 5000, quantidade: 2 }],
    freteCentavos: 1500,
  };

  test("a conta que fecha não é erro", () => {
    expect(conferirTotal({ ...conta, totalCentavos: 11500 })).toBeNull();
  });

  test("um frete esquecido aparece com a conta certa", () => {
    const erro = conferirTotal({ ...conta, totalCentavos: 10000 });
    expect(erro?.esperado).toMatch(/2 × R\$\s50,00 \+ R\$\s15,00.*115,00/);
    expect(erro?.aconteceu).toMatch(/100,00/);
  });

  test("soma mais de um produto", () => {
    const produtos = [
      ...conta.produtos,
      { precoCentavos: 3000, quantidade: 1 },
    ];
    const total = (totalCentavos: number) =>
      conferirTotal({ ...conta, produtos, totalCentavos });
    expect(total(14500)).toBeNull();
    expect(total(11500)?.esperado).toMatch(/2 × .*50,00 \+ 1 × .*30,00/);
  });

  test("sem um dos números, não acusa", () => {
    const semPreco = [{ precoCentavos: null, quantidade: 1 }];
    expect(
      conferirTotal({ ...conta, produtos: semPreco, totalCentavos: 1 }),
    ).toBeNull();
    expect(conferirTotal({ ...conta, totalCentavos: null })).toBeNull();
  });
});

test("acha preços fora de ordem, e aceita iguais", () => {
  expect(acharForaDeOrdem([100, 100, 200], "menor")).toBeNull();
  expect(acharForaDeOrdem([100, 300, 200], "menor")).toEqual([300, 200]);
  expect(acharForaDeOrdem([300, 200, 200], "maior")).toBeNull();
  expect(acharForaDeOrdem([], "maior")).toBeNull();
});

test("tira acentos sem mudar o resto", () => {
  expect(semAcentos("Tênis de corrida")).toBe("Tenis de corrida");
});

test("não lê o valor da linha seguinte quando falta o primeiro", () => {
  const texto = "Frete, em até 5 dias úteis\nR$ NaN\nTotal com frete\nR$ 95,00";
  expect(lerValorDe(texto, /Frete, em até \d+ dias úteis/)).toBeNull();
  expect(lerValorDe(texto, /Total com frete/)).toBe(9500);
});

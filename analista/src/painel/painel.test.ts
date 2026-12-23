import { describe, expect, test } from "vitest";
import { juntarEmSemanas, type ProdutoDoPainel } from "./dados.ts";
import { posicionar } from "./mare.ts";

test("juntarEmSemanas usa semanas completas, da mais antiga para a mais nova", () => {
  const dias = Array.from({ length: 16 }, (_, i) => ({
    dia: new Date(Date.UTC(2026, 10, i + 1)),
    visitas: 0,
    carrinhos: 0,
    vendas: 1,
  }));
  expect(juntarEmSemanas(dias)).toEqual([
    { inicio: "2026-11-03T00:00:00.000Z", vendas: 7 },
    { inicio: "2026-11-10T00:00:00.000Z", vendas: 7 },
  ]);
});

describe("o mapa da maré", () => {
  const produto = (mudancas: Partial<ProdutoDoPainel>) =>
    ({
      situacao: "vendendo",
      vendas: 5,
      valorEmEstoqueCentavos: 1000,
      diasSemVender: 1,
      ...mudancas,
    }) as ProdutoDoPainel;
  const areia = (dias: number) =>
    produto({ situacao: "parado", vendas: 0, diasSemVender: dias });

  test("parado fica na areia, e quem vende mais vai mais longe na água", () => {
    const [velho, novo, pouco, muito] = posicionar([
      areia(60),
      areia(31),
      produto({ vendas: 5 }),
      produto({ vendas: 9 }),
    ]).map((b) => b.x);
    expect(velho).toBeLessThan(novo!);
    expect(novo).toBeLessThan(pouco!);
    expect(pouco).toBeLessThan(muito!);
  });

  test("em barcos vizinhos, o mastro da esquerda é mais alto", () => {
    const [a, b] = posicionar([areia(45), areia(41)]);
    expect(a!.mastro).toBeGreaterThan(b!.mastro);
  });

  test("funciona sem nenhum produto vendendo", () => {
    for (const { x } of posicionar([areia(40), produto({ vendas: 0 })])) {
      expect(x).toBeGreaterThan(0);
    }
  });
});

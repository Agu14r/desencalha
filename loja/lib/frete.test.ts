import { expect, test } from "vitest";
import { escreverCep, juntarFretes, lerCep } from "./frete.ts";

test.each(["01310-100", "01310100", " 01310-100 "])('aceita "%s"', (cep) => {
  expect(lerCep(cep)).toBe("01310100");
});

test.each([null, "", "123", "0131-0100", "01310-1000", "abcde-fgh"])(
  "recusa %j",
  (cep) => {
    expect(lerCep(cep)).toBeNull();
  },
);

test.each([
  ["01310", "01310"],
  ["013101", "01310-1"],
  ["01310-100", "01310-100"],
  ["01310-", "01310"],
  ["a01310 1009", "01310-100"],
])("escreve %j como %j", (texto, cep) => {
  expect(escreverCep(texto)).toBe(cep);
});

test("vale o maior frete e o maior prazo", () => {
  expect(
    juntarFretes([
      { valorCentavos: 5990, prazoDias: 4 },
      { valorCentavos: 890, prazoDias: 6 },
    ]),
  ).toEqual({ valorCentavos: 5990, prazoDias: 6 });
});

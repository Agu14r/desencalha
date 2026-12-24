import { afterEach, describe, expect, test, vi } from "vitest";
import { categorias } from "../../banco/src/dados/produtos.ts";
import { defeitos, defeitosSutis, parados } from "../../banco/src/gabarito.ts";
import {
  DEFEITOS,
  DEFEITOS_SUTIS,
  fotoPrincipal,
  lerDefeitos,
  tamanhoTravado,
} from "./defeitos.ts";

afterEach(() => vi.unstubAllEnvs());

describe("lerDefeitos", () => {
  test.each([undefined, "", " , "])("%j não liga nada", (texto) => {
    expect(lerDefeitos(texto).size).toBe(0);
  });

  test('"todos" liga todos', () => {
    expect([...lerDefeitos("todos")]).toEqual(Object.keys(DEFEITOS));
  });

  test('"sutis" liga os que ficam fora da demonstração', () => {
    expect([...lerDefeitos("sutis")]).toEqual(Object.keys(DEFEITOS_SUTIS));
  });

  test("liga só os pedidos", () => {
    expect([...lerDefeitos("foto-quebrada, link-quebrado")]).toEqual([
      "foto-quebrada",
      "link-quebrado",
    ]);
  });

  test("reclama de um nome errado", () => {
    expect(() => lerDefeitos("foto-quebrda")).toThrow("foto-quebrda");
  });
});

test("um defeito só aparece no produto certo, e só quando ligado", () => {
  const foto = "/fotos/tenis-de-lona-1.webp";
  expect(fotoPrincipal("tenis-de-lona", foto)).toBe(foto);

  vi.stubEnv("DEFEITOS", "todos");
  expect(fotoPrincipal("tenis-de-lona", foto)).not.toBe(foto);
  expect(fotoPrincipal("vestido-azul", foto)).toBe(foto);
  expect(tamanhoTravado("vestido-longo-verde", "M")).toBe(true);
  expect(tamanhoTravado("vestido-longo-verde", "P")).toBe(false);
});

test("o gabarito tem os mesmos defeitos, nos mesmos produtos", () => {
  const porNome = (lista: typeof defeitos) =>
    Object.fromEntries(lista.map((d) => [d.nome, d.produto]));
  expect(porNome(defeitos)).toEqual(DEFEITOS);
  expect(porNome(defeitosSutis)).toEqual(DEFEITOS_SUTIS);
});

test("os defeitos ficam em produtos que existem e não estão parados", () => {
  const slugs = categorias.flatMap((c) => c.produtos.map((p) => p.slug));
  const slugsParados = parados.map((p) => p.slug);
  for (const { produto } of [...defeitos, ...defeitosSutis]) {
    if (!produto) continue;
    expect(slugs).toContain(produto);
    expect(slugsParados).not.toContain(produto);
  }
});

test("os defeitos da compra ficam em produtos que dá para comprar", () => {
  const comEstoque = categorias
    .flatMap((c) => c.produtos)
    .filter((p) => Object.values(p.estoque).some((pecas) => pecas > 0))
    .map((p) => p.slug);
  for (const { produto, pagina } of [...defeitos, ...defeitosSutis]) {
    if (!produto || !/^\/(carrinho|pagamento)/.test(pagina)) continue;
    expect(comEstoque).toContain(produto);
  }
});

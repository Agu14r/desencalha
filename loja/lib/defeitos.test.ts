import { afterEach, describe, expect, test, vi } from "vitest";
import { categorias } from "../../banco/src/dados/produtos.ts";
import { defeitos, parados } from "../../banco/src/gabarito.ts";
import {
  DEFEITOS,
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
  expect(Object.fromEntries(defeitos.map((d) => [d.nome, d.produto]))).toEqual(
    DEFEITOS,
  );
});

test("os defeitos ficam em produtos que existem e não estão parados", () => {
  const slugs = categorias.flatMap((c) => c.produtos.map((p) => p.slug));
  const slugsParados = parados.map((p) => p.slug);
  for (const { produto } of defeitos) {
    if (!produto) continue;
    expect(slugs).toContain(produto);
    expect(slugsParados).not.toContain(produto);
  }
});

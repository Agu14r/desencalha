import { expect, test } from "vitest";
import {
  arrumarPagina,
  comPergunta,
  lerEnderecos,
  lerEnderecosDoCss,
} from "./copia.ts";

const PAGINA = `<html><head><link rel="stylesheet" href="/_next/a.css"/><script src="/_next/a.js"></script></head><body><a href="/produto/x?cor=1">X</a><a href="/busca">B</a><a href="//fora.com/">F</a></body></html>`;

test("lerEnderecos acha só o que a cópia precisa", () => {
  expect(lerEnderecos(PAGINA)).toEqual(["/_next/a.css", "/produto/x"]);
});

test("lerEnderecosDoCss acha as letras a partir do lugar do CSS", () => {
  const css = `a{src:url(../media/x.woff2)}b{src:url("/y.png")}c{src:url(data:z)}`;
  expect(lerEnderecosDoCss(css, "/_next/static/chunks/a.css")).toEqual([
    "/_next/static/media/x.woff2",
    "/y.png",
  ]);
});

test("arrumarPagina troca o código da loja pelo robô e ajusta os links", () => {
  const nova = arrumarPagina(PAGINA, "/desencalha");
  expect(nova).not.toContain("a.js");
  expect(nova).toContain('href="/desencalha/produto/x?cor=1"');
  expect(nova).toContain('href="//fora.com/"');
  expect(nova).toContain('src="/desencalha/robo.js" data-exemplo="painel/"');
});

test("a segunda página da categoria vira uma pasta", () => {
  const link = '<a href="/categoria/bolsas?pagina=2">2</a>';
  expect(lerEnderecos(link)).toEqual(["/categoria/bolsas/pagina-2"]);
  expect(arrumarPagina(link, "")).toContain("/categoria/bolsas/pagina-2");
  expect(comPergunta("/categoria/bolsas/pagina-2")).toBe(
    "/categoria/bolsas?pagina=2",
  );
});

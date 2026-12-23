import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PrismaClient } from "@desencalha/banco";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { analisar } from "../analisar.ts";
import type { Andamento } from "../robo/tipos.ts";
import { criarServidor, lerChave } from "./servidor.ts";

const LOJA = "http://localhost:3000";
const CHAVE = "chave-de-teste";
const ANDAMENTO: Andamento = {
  etapa: "testando",
  feitos: 3,
  total: 9,
  segundos: 4,
  agora: { produto: "vestido-azul", fazendo: "Comprando no celular" },
  produtos: { "vestido-azul": "testando" },
};
const PASTA = "2026-12-23-05-10-54-analise-4";

let pasta: string;
let endereco: string;
let terminar: (erro?: Error) => void;
let comecou = 0;

// Quem usa o banco é a análise, que aqui é de mentira.
const banco = {} as PrismaClient;

const analiseDeMentira = (({ aoAvancar }) => {
  comecou++;
  aoAvancar?.(ANDAMENTO);
  return new Promise<never>((_, falhar) => {
    terminar = (erro = new Error("Fim")) => falhar(erro);
  });
}) as typeof analisar;

let servidor: ReturnType<typeof criarServidor>;
beforeAll(async () => {
  pasta = await mkdtemp(join(tmpdir(), "desencalha-"));
  await mkdir(join(pasta, PASTA));
  await writeFile(join(pasta, PASTA, "index.html"), "<p>painel</p>");
  await writeFile(join(pasta, PASTA, "painel.json"), "{}");
  // Uma análise que falhou deixa a pasta sem o painel.
  await mkdir(join(pasta, "2026-12-24-05-10-54-analise-5"));
  await writeFile(join(pasta, "segredo.json"), "{}");
  servidor = criarServidor({
    banco,
    loja: LOJA,
    pastaDosRelatorios: pasta,
    chave: CHAVE,
    rodarAnalise: analiseDeMentira,
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  endereco = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
afterAll(async () => {
  servidor.close();
  await rm(pasta, { recursive: true });
});

const pedir = (caminho: string, metodo = "GET", chave = CHAVE) =>
  fetch(endereco + caminho, {
    method: metodo,
    headers: { Authorization: `Bearer ${chave}` },
    redirect: "manual",
  });

describe("quem pode usar", () => {
  test("sem a chave certa, ninguém vê nem começa nada", async () => {
    expect((await pedir("/api/estado", "GET", "outra")).status).toBe(401);
    expect((await pedir("/api/analises", "POST", "")).status).toBe(401);
    expect(comecou).toBe(0);
  });

  test("só a loja pode ler as respostas em um navegador", async () => {
    const resposta = await pedir("/api/estado");
    expect(resposta.headers.get("access-control-allow-origin")).toBe(LOJA);
  });

  test("recusa um pedido feito com o nome de outro site", async () => {
    // O fetch não deixa trocar o Host; o request deixa.
    const codigo = await new Promise((ok, falhar) => {
      request(endereco, { headers: { Host: "site-ruim.com" } }, (r) => {
        r.resume();
        ok(r.statusCode);
      })
        .on("error", falhar)
        .end();
    });
    expect(codigo).toBe(403);
  });

  test("não entrega arquivos de fora das análises", async () => {
    for (const caminho of [
      "/segredo.json",
      "/analises/segredo.json",
      `/analises/${PASTA}/..%2f..%2fsegredo.json`,
      `/analises/${PASTA}/.chave`,
    ]) {
      expect((await pedir(caminho)).status, caminho).toBe(404);
    }
  });
});

test("a página inicial leva à última análise", async () => {
  const resposta = await pedir("/");
  expect(resposta.headers.get("location")).toBe(`/analises/${PASTA}/`);
  const pagina = await pedir(`/analises/${PASTA}/`);
  expect(await pagina.text()).toBe("<p>painel</p>");
});

test("/abrir leva à loja com a chave", async () => {
  expect((await pedir("/abrir")).headers.get("location")).toBe(
    `${LOJA}/#desencalha=${CHAVE}`,
  );
});

test("testa uma vez por vez, mostra o andamento e conta se falhou", async () => {
  expect((await pedir("/api/analises", "POST")).status).toBe(202);
  expect((await pedir("/api/analises", "POST")).status).toBe(409);
  expect(comecou).toBe(1);
  const durante = await (await pedir("/api/estado")).json();
  expect(durante.andamento).toEqual(ANDAMENTO);

  terminar(new Error("A loja não respondeu"));
  await new Promise((ok) => setTimeout(ok, 10));
  const depois = await (await pedir("/api/estado")).json();
  expect(depois.andamento).toBeNull();
  expect(depois.falha).toBe("A loja não respondeu");
});

test("a chave é criada uma vez e continua a mesma", async () => {
  const primeira = await lerChave(pasta);
  expect(primeira).toMatch(/^[\w-]{32}$/);
  expect(await lerChave(pasta)).toBe(primeira);
  expect(await readFile(join(pasta, ".chave"), "utf8")).toBe(primeira);
});

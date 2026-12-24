import { describe, expect, test } from "vitest";
import { juntarEspalhados, juntarFalhas, julgar } from "./confirmar.ts";
import type { Teste } from "./execucao.ts";
import { Fila } from "./fila.ts";
import { nomeDaProva } from "./index.ts";
import { ehPrimeiraPaginaDeCategoria, slugDoProduto } from "./mapa.ts";
import { validarEndereco } from "./seguranca.ts";
import type { ErroEncontrado, Falha, Tela } from "./tipos.ts";

describe("validarEndereco", () => {
  test.each(["http://localhost:3000", "http://127.0.0.1:3991/"])(
    "aceita %s",
    (endereco) => {
      expect(validarEndereco(endereco).href).toContain(endereco);
    },
  );

  test.each([
    "https://loja.com.br",
    "http://localhost.exemplo.com",
    "http://localhost@exemplo.com",
    "http://192.168.0.10",
    "file:///C:/",
    "nada",
  ])("recusa %s", (endereco) => {
    expect(() => validarEndereco(endereco)).toThrow("só acessa a loja falsa");
  });
});

describe("julgar", () => {
  const foto = { tipo: "foto-quebrada" } as const;

  test("falhou nas 3: confirmado", () => {
    expect(julgar(foto, 3)).toBe("confirmado");
  });
  test("falhou em 2: instável", () => {
    expect(julgar(foto, 2)).toBe("instavel");
  });
  test("falhou em 1: não é registrado", () => {
    expect(julgar(foto, 1)).toBeNull();
  });
  test("lentidão usa a mediana: 2 de 3 já confirmam", () => {
    expect(julgar({ tipo: "pagina-lenta" }, 2)).toBe("confirmado");
    expect(julgar({ tipo: "pagina-lenta" }, 1)).toBeNull();
  });
});

test("juntarFalhas transforma a mesma foto em três páginas em um erro só", () => {
  const vista = (pagina: string, produto: string | null, tela: Tela) => ({
    falha: {
      chave: "foto:/a.svg",
      tipo: "foto-quebrada",
      descricao: "",
      pagina,
      produto,
      tecnico: { passos: [], esperado: "", aconteceu: "", dados: [] },
    } satisfies Falha,
    teste: {
      nome: pagina,
      fazendo: "",
      produto,
      tela,
      executar: async () => {},
    } satisfies Teste,
  });
  const juntas = juntarFalhas([
    vista("/categoria/tenis", null, "computador"),
    vista("/produto/tenis-de-lona", "tenis-de-lona", "celular"),
    vista("/produto/tenis-de-lona", "tenis-de-lona", "computador"),
  ]);
  expect(juntas).toHaveLength(1);
  expect(juntas[0]?.falha.pagina).toBe("/produto/tenis-de-lona");
  expect(juntas[0]?.teste.tela).toBe("computador");
  expect(juntas[0]?.telas).toEqual(["computador", "celular"]);
});

describe("Fila", () => {
  test("respeita o limite e devolve cada resultado", async () => {
    const fila = new Fila(2);
    let agora = 0;
    let maximo = 0;
    const dobrar = (n: number) => async () => {
      maximo = Math.max(maximo, ++agora);
      await new Promise((pronto) => setTimeout(pronto, 6 - n));
      agora--;
      return n * 2;
    };
    const dobros = [1, 2, 3, 4, 5].map((n) => fila.adicionar(dobrar(n)));
    expect(await Promise.all(dobros)).toEqual([2, 4, 6, 8, 10]);
    expect(maximo).toBe(2);
  });

  test("uma tarefa pode passar na frente, e uma falha não trava a fila", async () => {
    const fila = new Fila(1);
    const ordem: string[] = [];
    const anotar = (nome: string) => async () => void ordem.push(nome);
    const ruim = fila.adicionar(() => Promise.reject(new Error("falhou")));
    const depois = fila.adicionar(anotar("depois"));
    const antes = fila.adicionar(anotar("antes"), { naFrente: true });
    await expect(ruim).rejects.toThrow("falhou");
    await Promise.all([antes, depois]);
    expect(ordem).toEqual(["antes", "depois"]);
  });
});

test("entende os endereços da loja", () => {
  expect(slugDoProduto("/produto/vestido-azul")).toBe("vestido-azul");
  expect(slugDoProduto("/categoria/vestidos")).toBeNull();
  expect(ehPrimeiraPaginaDeCategoria("/categoria/bolsas")).toBe(true);
  expect(ehPrimeiraPaginaDeCategoria("/categoria/bolsas?pagina=2")).toBe(false);
});

test("nomeDaProva serve para nome de arquivo", () => {
  expect(nomeDaProva({ chave: "tamanho:vestido-azul:Único" }, "webm")).toBe(
    "tamanho-vestido-azul-unico.webm",
  );
});

test("juntarEspalhados faz um erro só do que quebra em vários produtos", () => {
  const erro = (produto: string | null): ErroEncontrado => ({
    chave: `carrinho:${produto}`,
    tipo: "carrinho-com-erro",
    descricao: "O produto não entra no carrinho",
    pagina: `/produto/${produto}`,
    produto,
    gravidade: "grave",
    situacao: "confirmado",
    telas: ["computador"],
    vezes: 3,
    prova: "a.webm",
    tecnico: { passos: [], esperado: "", aconteceu: "", dados: [] },
  });
  const seis = ["a", "b", "c", "d", "e", "f"].map(erro);
  const [junto, ...resto] = juntarEspalhados(seis, 20);
  expect(resto).toEqual([]);
  expect(junto?.produto).toBeNull();
  expect(junto?.descricao).toContain("6 produtos");
  // Poucos, ou uma parte pequena de uma loja grande, continuam separados.
  expect(juntarEspalhados(seis.slice(0, 4), 20)).toHaveLength(4);
  expect(juntarEspalhados(seis, 100)).toHaveLength(6);
});

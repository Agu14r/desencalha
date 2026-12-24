import { expect, test } from "vitest";
import type { ErroDoPainel, Painel } from "./dados.ts";
import { escreverErro, relatorio } from "./relatorio.ts";

const frete: ErroDoPainel = {
  id: 2,
  titulo: "Frete com erro",
  lugar: "Mochila urbana",
  produto: "mochila-urbana",
  gravidade: "grave",
  instavel: false,
  descricao: "O frete não é calculado",
  pagina: "/carrinho",
  telas: ["computador", "celular"],
  alvo: "body > main",
  foto: "provas/frete.jpg",
  video: "provas/frete.webm",
  vezes: 3,
  tentativas: 3,
  tecnico: {
    passos: ["Abrir /carrinho no computador", "Calcular o frete"],
    esperado: "O valor aparece",
    aconteceu: "O servidor respondeu com o erro 500",
    dados: [["Resposta", "GET /api/frete: 500"]],
  },
};
const painel = (listaDeErros: ErroDoPainel[]) =>
  ({
    loja: "http://localhost:3000",
    feitaEm: "2026-12-23T12:00:00.000Z",
    graves: listaDeErros.length,
    paginasTestadas: 40,
    inconclusos: [],
    ambiente: {
      navegador: "Chromium 150",
      telas: { computador: "1280 x 800", celular: "390 x 844" },
    },
    listaDeErros,
  }) as unknown as Painel;

test("o texto copiado basta para repetir o erro", () => {
  const texto = escreverErro(frete, painel([frete]));
  expect(texto).toContain("NAV-2 · Frete com erro · Estraga a compra\n");
  expect(texto).toContain("Página: http://localhost:3000/carrinho\n");
  expect(texto).toContain(
    "Telas: Computador (1280 x 800) e celular (390 x 844)\n",
  );
  expect(texto).toContain("2. Calcular o frete\n");
  expect(texto).toContain("Repetição: Falhou em 3 de 3 tentativas\n");
  expect(texto).toContain("Resposta: GET /api/frete: 500\n");
  expect(texto).toContain("no Chromium 150");
});

test("sem dados técnicos, o texto não deixa um título vazio", () => {
  const semDados = {
    ...frete,
    alvo: null,
    tecnico: { ...frete.tecnico, dados: [] },
  };
  expect(escreverErro(semDados, painel([semDados]))).not.toContain(
    "Dados técnicos",
  );
});

test("o HTML da loja aparece como texto, e não vira código", () => {
  const botao = {
    ...frete,
    tecnico: {
      ...frete.tecnico,
      dados: [["Botão", '<button onclick="x()">']] as [string, string][],
    },
  };
  const { texto } = relatorio(painel([botao]));
  expect(texto).not.toContain("<button onclick");
  expect(texto).toContain("&lt;button onclick=&quot;x()&quot;&gt;");
});

test("sem erros, não há o que copiar nem salvar", () => {
  const { texto } = relatorio(painel([]));
  expect(texto).toContain("Nenhum erro para encaminhar");
  expect(texto).not.toContain("data-copiar");
  expect(texto).not.toContain("data-imprimir");
});

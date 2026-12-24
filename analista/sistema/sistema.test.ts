// Roda a análise completa e compara com o gabarito. Precisa do banco criado e da
// loja compilada.
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { conectar } from "@desencalha/banco";
import { defeitos, defeitosSutis, parados } from "@desencalha/banco/gabarito";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { chromium } from "playwright";
import { analisar } from "../src/analisar.ts";
import { criarServidor } from "../src/painel/servidor.ts";
import { abrirLoja } from "./loja.ts";

/** Os produtos que abrem o painel: com erro grave ou parados no estoque. */
const precisam = new Set([
  ...defeitos.filter((d) => d.gravidade === "grave").map((d) => d.produto),
  ...parados.map((p) => p.slug),
]);

const banco = conectar();
let pasta: string;
/** As análises destes testes, para não sobrarem no histórico de quem usa. */
const criadas: number[] = [];
beforeAll(async () => {
  pasta = await mkdtemp(join(tmpdir(), "desencalha-"));
});
afterAll(async () => {
  await banco.analise.deleteMany({ where: { id: { in: criadas } } });
  await banco.$disconnect();
  await rm(pasta, { recursive: true, force: true });
});

async function analisarLoja(porta: number, quais: string) {
  const loja = await abrirLoja(porta, quais);
  try {
    return await analisarEAnotar({
      banco,
      loja: loja.endereco,
      pastaDosRelatorios: pasta,
    });
  } finally {
    loja.fechar();
  }
}
/** Faz como quem vende: abre a loja pelo painel e manda o robô testar. */
async function analisarPeloPopUp(porta: number, portaDoPainel: number) {
  const painel = `http://localhost:${portaDoPainel}`;
  const loja = await abrirLoja(porta, "todos", painel);
  let resultado: Resultado | undefined;
  const servidor = criarServidor({
    banco,
    loja: loja.endereco,
    pastaDosRelatorios: pasta,
    chave: "chave-de-teste",
    rodarAnalise: async (opcoes) => (resultado = await analisarEAnotar(opcoes)),
  });
  servidor.listen(portaDoPainel, "localhost");
  const navegador = await chromium.launch();
  try {
    const pagina = await navegador.newPage();
    const robo = pagina.locator("desencalha-robo");

    // Cliente não vê o robô.
    await pagina.goto(loja.endereco, { waitUntil: "networkidle" });
    expect(await robo.count()).toBe(0);
    expect(await pagina.locator("desencalha-produto").count()).toBe(0);

    await pagina.goto(`${painel}/abrir`);
    await robo.getByRole("button", { name: "Testar a loja" }).click();
    await robo
      .getByText(`Terminei! Achei ${defeitos.length} erros.`)
      .waitFor({ timeout: 4 * 60 * 1000 });

    // O botão na foto abre a ficha do produto, que cresce e leva ao erro.
    await pagina.goto(`${loja.endereco}/categoria/vestidos`);
    await pagina
      .getByRole("button", { name: /Ver os números de Vestido longo verde/ })
      .click();
    const ficha = pagina.getByRole("dialog", {
      name: "Números de Vestido longo verde",
    });
    await ficha.getByRole("button", { name: "Expandir" }).click();
    await ficha.getByText("Vendas por semana").waitFor();
    await ficha.getByRole("button", { name: "Ver o vídeo do erro" }).click();
    await robo
      .getByText("Tamanho que não seleciona: Vestido longo verde")
      .waitFor();

    // Leva até o erro e abre o painel completo.
    await robo.getByRole("tab", { name: /Erros/ }).click();
    while (!(await robo.getByText(`Erro 1 de ${defeitos.length}`).count())) {
      await robo.getByRole("button", { name: "Erro anterior" }).click();
    }
    const enviar = robo.getByRole("link", {
      name: "Enviar para o desenvolvimento",
    });
    expect(await enviar.getAttribute("href")).toMatch(/#nav-1$/);
    // À vista sem rolar a janela do robô.
    const { y, height } = (await enviar.boundingBox())!;
    expect(y + height).toBeLessThan(pagina.viewportSize()!.height);
    await robo.getByRole("link", { name: "Ir até o erro" }).click();
    await pagina.waitForURL("**/produto/camiseta-listrada");
    const link = robo.getByRole("link", { name: "Abrir o painel" });
    await pagina.goto((await link.getAttribute("href"))!);
    await pagina
      .getByRole("heading", {
        name: `Oi! Estes ${precisam.size} produtos precisam de você`,
      })
      .waitFor();
  } finally {
    await navegador.close();
    servidor.close();
    servidor.closeAllConnections();
    loja.fechar();
  }
  return resultado!;
}

type Resultado = Awaited<ReturnType<typeof analisarLoja>>;

const diagnosticosDe = ({ diagnosticos }: Resultado) =>
  diagnosticos.map((d) => ({
    slug: d.produto.slug,
    diasParado: d.diasParado,
    valorParadoCentavos: d.valorParadoCentavos,
    diagnostico: d.resultado.etapa && {
      etapa: d.resultado.etapa,
      pistas: d.pistas,
      confianca: d.confianca,
    },
    precoSugeridoCentavos: d.precoSugeridoCentavos ?? undefined,
  }));
const gabaritoDosParados = parados.map((p) => ({
  ...p,
  precoSugeridoCentavos: p.precoSugeridoCentavos,
}));

async function analisarEAnotar(opcoes: Parameters<typeof analisar>[0]) {
  const resultado = await analisar(opcoes);
  criadas.push(resultado.id);
  return resultado;
}

describe.concurrent("sistema completo", () => {
  test("com a loja quebrada, acha tudo que está no gabarito", async () => {
    const resultado = await analisarPeloPopUp(3981, 3983);
    const { robo, plano, pagina: caminho, painel, id } = resultado;

    expect(robo.inconclusos).toEqual([]);
    const resumir = (
      lista: { gravidade: string; produto: string | null; pagina: string }[],
    ) => lista.map((e) => `${e.gravidade} ${e.produto} ${e.pagina}`).sort();
    expect(resumir(robo.erros)).toEqual(resumir(defeitos));
    expect(diagnosticosDe(resultado)).toEqual(gabaritoDosParados);

    // As semanas de cada produto somam as da loja.
    for (const [i, { inicio, vendas }] of painel.vendasPorSemana.entries()) {
      const semanas = painel.produtos.flatMap(({ semanas }) =>
        semanas.filter((s) => s.inicio === inicio),
      );
      expect(semanas.length, `semana ${i + 1}`).toBeGreaterThan(0);
      expect(semanas.reduce((soma, s) => soma + s.vendas, 0)).toBe(vendas);
    }

    // Todo erro e todo produto parado têm uma ação.
    const origens = new Set(
      plano.map((a) => a.origem.erro ?? a.origem.diagnostico),
    );
    expect(origens.size).toBe(defeitos.length + parados.length);

    // Todo erro tem uma foto, e só os que estragam a compra têm vídeo.
    const pagina = await readFile(caminho, "utf8");
    for (const { foto, video, gravidade } of painel.listaDeErros) {
      expect(video !== null, foto).toBe(gravidade === "grave");
      for (const arquivo of [foto, video].filter((a) => a !== null)) {
        expect(pagina).toContain(`"${arquivo}"`);
        expect(existsSync(join(dirname(caminho), arquivo)), arquivo).toBe(true);
      }
    }

    // O relatório leva o que a equipe técnica precisa para repetir cada erro.
    for (const { id, vezes, tentativas, tecnico } of painel.listaDeErros) {
      expect(pagina).toContain(`id="nav-${id}"`);
      expect(vezes).toBeLessThanOrEqual(tentativas);
      expect(tecnico.passos[0]).toMatch(/^Abrir \/.* no (computador|celular)$/);
      expect(tecnico.esperado).not.toBe("");
      expect(tecnico.aconteceu).not.toBe("");
    }
    const dadosDe = (tipo: string) =>
      robo.erros.find((e) => e.tipo === tipo)?.tecnico.dados.join("\n");
    expect(dadosDe("frete-com-erro")).toMatch(/\/api\/frete.*: 500/);
    expect(dadosDe("link-quebrado")).toMatch(/: 404/);
    expect(dadosDe("botao-escondido")).toContain("display: none");

    // Todo parado está no relatório de produtos, com quem ele foi comparado.
    for (const { slug } of parados) {
      expect(pagina).toContain(`id="relatorio-${slug}"`);
      const { diagnostico } = painel.produtos.find((p) => p.slug === slug)!;
      expect(diagnostico!.comparadoCom).toHaveLength(diagnostico!.parecidos);
    }

    // A gestão cabe em uma folha.
    const navegador = await chromium.launch();
    try {
      const folha = await navegador.newPage();
      await folha.goto(`${pathToFileURL(caminho)}#relatorio-de-gestao`);
      const pdf = await folha.pdf({ preferCSSPageSize: true });
      expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(
        1,
      );
    } finally {
      await navegador.close();
    }

    const guardada = await banco.analise.findUniqueOrThrow({
      where: { id },
      include: {
        _count: { select: { erros: true, diagnosticos: true, acoes: true } },
      },
    });
    expect(guardada.situacao).toBe("concluida");
    expect(guardada._count).toEqual({
      erros: defeitos.length,
      diagnosticos: parados.length,
      acoes: plano.length,
    });
  });

  test("com a loja funcionando, não acusa nenhum erro", async () => {
    const resultado = await analisarLoja(3982, "");
    expect(resultado.robo.inconclusos).toEqual([]);
    expect(resultado.robo.erros).toEqual([]);
    expect(diagnosticosDe(resultado)).toEqual(gabaritoDosParados);
  });
});

// Depois dos outros, para três robôs não disputarem o mesmo computador.
test("com a loja funcionando, mas entregando a coisa errada, acha tudo", async () => {
  const { robo } = await analisarLoja(3984, "sutis");
  expect(robo.inconclusos).toEqual([]);
  // Vários aparecem em mais de uma página, e qualquer uma delas serve.
  const resumir = (lista: { gravidade: string; produto: string | null }[]) =>
    lista.map((e) => `${e.gravidade} ${e.produto}`).sort();
  expect(resumir(robo.erros)).toEqual(resumir(defeitosSutis));
  // Cada defeito é um problema diferente, e nenhum pode ser contado como outro.
  const avisos = robo.erros.map((e) => `${e.tipo} ${e.produto} ${e.descricao}`);
  expect(new Set(avisos).size).toBe(defeitosSutis.length);
});

test("nenhum pedido foi criado", async () => {
  expect(await banco.pedido.count()).toBe(0);
});

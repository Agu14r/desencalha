// Roda a análise completa e compara com o gabarito. Precisa do banco criado e da
// loja compilada.
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { conectar } from "@desencalha/banco";
import { defeitos, parados } from "@desencalha/banco/gabarito";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { capaDoVideo } from "../src/robo/execucao.ts";
import { analisar } from "../src/analisar.ts";
import { abrirLoja } from "./loja.ts";

const banco = conectar();
let pasta: string;
beforeAll(async () => {
  pasta = await mkdtemp(join(tmpdir(), "desencalha-"));
});
afterAll(async () => {
  await banco.$disconnect();
  await rm(pasta, { recursive: true, force: true });
});

async function analisarLoja(porta: number, quais: string) {
  const loja = await abrirLoja(porta, quais);
  try {
    return await analisar({
      banco,
      loja: loja.endereco,
      pastaDosRelatorios: pasta,
    });
  } finally {
    loja.fechar();
  }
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

describe.concurrent("sistema completo", () => {
  test("com a loja quebrada, acha tudo que está no gabarito", async () => {
    const resultado = await analisarLoja(3981, "todos");
    const { robo, plano, relatorio, id } = resultado;

    expect(robo.inconclusos).toEqual([]);
    const resumir = (
      lista: { gravidade: string; produto: string | null; pagina: string }[],
    ) => lista.map((e) => `${e.gravidade} ${e.produto} ${e.pagina}`).sort();
    expect(resumir(robo.erros)).toEqual(resumir(defeitos));
    expect(diagnosticosDe(resultado)).toEqual(gabaritoDosParados);

    // Todo erro e todo produto parado têm uma ação.
    const origens = new Set(
      plano.map((a) => a.origem.erro ?? a.origem.diagnostico),
    );
    expect(origens.size).toBe(defeitos.length + parados.length);

    // O relatório existe, e cada erro tem um vídeo e uma foto que abrem a partir dele.
    const pagina = await readFile(relatorio, "utf8");
    for (const { prova } of robo.erros) {
      expect(pagina).toContain(`src="provas/${prova}"`);
      for (const arquivo of [prova, capaDoVideo(prova)]) {
        const caminho = join(dirname(relatorio), "provas", arquivo);
        expect(existsSync(caminho), arquivo).toBe(true);
      }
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

test("nenhum pedido foi criado", async () => {
  expect(await banco.pedido.count()).toBe(0);
});

import type { Prisma, PrismaClient } from "@desencalha/banco";
import type { DadosDaAnalise } from "./analisar.ts";

/** Grava tudo de uma vez: ou a análise fica completa no banco, ou nada fica. */
export async function guardarAnalise(
  banco: PrismaClient,
  analiseId: number,
  { robo, diagnosticos, plano, produtos }: DadosDaAnalise,
) {
  const idDoProduto = new Map(produtos.map((p) => [p.slug, p.id]));

  await banco.$transaction(async (tx) => {
    const idDaOrigem = new Map<object, number>();
    for (const erro of robo.erros) {
      const { id } = await tx.erro.create({
        data: {
          analiseId,
          tipo: erro.tipo,
          gravidade: erro.gravidade,
          situacao: erro.situacao,
          descricao: erro.descricao,
          pagina: erro.pagina,
          prova: erro.prova,
          produtoId: (erro.produto && idDoProduto.get(erro.produto)) || null,
        },
      });
      idDaOrigem.set(erro, id);
    }
    for (const d of diagnosticos) {
      const { id } = await tx.diagnostico.create({
        data: {
          analiseId,
          produtoId: d.produto.id,
          diasParado: d.diasParado,
          valorParadoCentavos: d.valorParadoCentavos,
          etapa: d.resultado.etapa,
          causa: d.causa,
          confianca: d.confianca,
          numeros: {
            produto: {
              visitas: d.produto.visitas,
              carrinhos: d.produto.carrinhos,
              vendas: d.produto.vendas,
            },
            parecidos: { ...d.parecidos },
            pistas: d.pistas,
            falta: d.resultado.falta,
            precoSugeridoCentavos: d.precoSugeridoCentavos,
          } satisfies Prisma.InputJsonObject,
        },
      });
      idDaOrigem.set(d, id);
    }
    await tx.acao.createMany({
      data: plano.map(
        ({ prioridade, origem, oQueFazer, porQue, conferirEm }) => ({
          analiseId,
          prioridade,
          oQueFazer,
          porQue,
          conferirEm,
          erroId: origem.erro && idDaOrigem.get(origem.erro),
          diagnosticoId:
            origem.diagnostico && idDaOrigem.get(origem.diagnostico),
        }),
      ),
    });
    await tx.analise.update({
      where: { id: analiseId },
      data: {
        situacao: "concluida",
        fim: new Date(),
        paginasTestadas: robo.paginasTestadas,
        inconclusos: robo.inconclusos,
      },
    });
  });
}

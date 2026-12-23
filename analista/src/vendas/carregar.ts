import type { PrismaClient } from "@desencalha/banco";
import { somarDias } from "../datas.ts";
import { REGRAS } from "../regras.ts";
import type { ProdutoDaLoja } from "./tipos.ts";

export interface NumerosDoDia {
  dia: Date;
  visitas: number;
  carrinhos: number;
  vendas: number;
}

export interface DadosDaLoja {
  /** O dia seguinte ao último com números. É o "hoje" de todas as contas. */
  hoje: Date;
  produtos: ProdutoDaLoja[];
  /** Os números da loja inteira em cada dia, do mais antigo para o mais novo. */
  dias: NumerosDoDia[];
}

export async function carregarDados(banco: PrismaClient): Promise<DadosDaLoja> {
  const { _max: ultimo } = await banco.metricaDiaria.aggregate({
    _max: { dia: true },
  });
  if (!ultimo.dia) {
    throw new Error(
      'Não há números de venda no banco. Rode "npm run banco:criar" antes.',
    );
  }
  const hoje = somarDias(ultimo.dia, 1);

  const [produtos, totais, ultimasVendas, dias] = await Promise.all([
    banco.produto.findMany({
      include: {
        categoria: { select: { slug: true } },
        variacoes: { select: { estoque: true } },
        fotos: { select: { endereco: true }, orderBy: { ordem: "asc" } },
      },
      orderBy: { id: "asc" },
    }),
    banco.metricaDiaria.groupBy({
      by: ["produtoId"],
      where: { dia: { gte: somarDias(hoje, -REGRAS.vendas.diasDeHistorico) } },
      _sum: { visitas: true, carrinhos: true, vendas: true },
    }),
    banco.metricaDiaria.groupBy({
      by: ["produtoId"],
      where: { vendas: { gt: 0 } },
      _max: { dia: true },
    }),
    banco.metricaDiaria.groupBy({
      by: ["dia"],
      _sum: { visitas: true, carrinhos: true, vendas: true },
      orderBy: { dia: "asc" },
    }),
  ]);
  const totalDe = new Map(totais.map((t) => [t.produtoId, t._sum]));
  const ultimaVendaDe = new Map(
    ultimasVendas.map((v) => [v.produtoId, v._max.dia]),
  );

  return {
    hoje,
    dias: dias.map(({ dia, _sum }) => ({
      dia,
      visitas: _sum.visitas ?? 0,
      carrinhos: _sum.carrinhos ?? 0,
      vendas: _sum.vendas ?? 0,
    })),
    produtos: produtos.map((p) => ({
      id: p.id,
      slug: p.slug,
      nome: p.nome,
      categoria: p.categoria.slug,
      precoCentavos: p.precoCentavos,
      custoCentavos: p.custoCentavos,
      freteCentavos: p.freteCentavos,
      prazoEntregaDias: p.prazoEntregaDias,
      fotos: p.fotos.length,
      foto: p.fotos[0]?.endereco ?? null,
      letrasNaDescricao: p.descricao.length,
      temTabelaDeMedidas: p.tabelaMedidas !== null,
      estoque: p.variacoes.map((v) => v.estoque),
      entrouEm: p.entrouEm,
      voltouAoEstoqueEm: p.voltouAoEstoqueEm,
      ultimaVenda: ultimaVendaDe.get(p.id) ?? null,
      visitas: totalDe.get(p.id)?.visitas ?? 0,
      carrinhos: totalDe.get(p.id)?.carrinhos ?? 0,
      vendas: totalDe.get(p.id)?.vendas ?? 0,
    })),
  };
}

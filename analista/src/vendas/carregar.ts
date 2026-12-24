import type { PrismaClient } from "@desencalha/banco";
import { somarDias } from "../datas.ts";
import type { Cadastro } from "../robo/cadastro.ts";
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
  /** Os últimos 60 dias de cada produto, pelo slug. */
  diasDoProduto: Map<string, NumerosDoDia[]>;
  /** O que a loja deveria mostrar, para o robô comparar. */
  cadastro: Cadastro;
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

  const [produtos, totais, ultimasVendas, dias, porProduto] = await Promise.all(
    [
      banco.produto.findMany({
        include: {
          categoria: { select: { nome: true, slug: true } },
          variacoes: { select: { tamanho: true, estoque: true } },
          fotos: { select: { endereco: true }, orderBy: { ordem: "asc" } },
        },
        orderBy: { id: "asc" },
      }),
      banco.metricaDiaria.groupBy({
        by: ["produtoId"],
        where: {
          dia: { gte: somarDias(hoje, -REGRAS.vendas.diasDeHistorico) },
        },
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
      banco.metricaDiaria.findMany({
        where: {
          dia: { gte: somarDias(hoje, -2 * REGRAS.vendas.diasDeHistorico) },
        },
      }),
    ],
  );
  const totalDe = new Map(totais.map((t) => [t.produtoId, t._sum]));
  const ultimaVendaDe = new Map(
    ultimasVendas.map((v) => [v.produtoId, v._max.dia]),
  );

  const numerosDe = new Map(
    porProduto.map((n) => [`${n.produtoId} ${n.dia.getTime()}`, n]),
  );
  const ultimosDias = dias.slice(-2 * REGRAS.vendas.diasDeHistorico);

  return {
    hoje,
    // Um dia sem números conta como zero, mas só depois que o produto entrou.
    diasDoProduto: new Map(
      produtos.map((p) => [
        p.slug,
        ultimosDias.flatMap(({ dia }) => {
          const n = numerosDe.get(`${p.id} ${dia.getTime()}`);
          if (!n && dia < p.entrouEm) return [];
          return {
            dia,
            visitas: n?.visitas ?? 0,
            carrinhos: n?.carrinhos ?? 0,
            vendas: n?.vendas ?? 0,
          };
        }),
      ]),
    ),
    cadastro: new Map(
      produtos.map((p) => [
        p.slug,
        {
          nome: p.nome,
          descricao: p.descricao,
          medidas: p.tabelaMedidas,
          precoCentavos: p.precoCentavos,
          categoria: p.categoria.slug,
          nomeDaCategoria: p.categoria.nome,
          freteCentavos: p.freteCentavos,
          prazoDias: p.prazoEntregaDias,
          foto: p.fotos[0]?.endereco ?? null,
          fotos: p.fotos.map((f) => f.endereco),
          estoque: new Map(p.variacoes.map((v) => [v.tamanho, v.estoque])),
        },
      ]),
    ),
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
      categoria: p.categoria.nome,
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

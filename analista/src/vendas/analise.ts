// As contas das regras de negócio, sem banco nem navegador.
import { diasEntre } from "../datas.ts";
import { REGRAS } from "../regras.ts";
import type { Etapa, Visibilidade } from "../robo/tipos.ts";
import type { EtapaAchada, Parecidos, Pista, ProdutoDaLoja } from "./tipos.ts";

const regras = REGRAS.vendas;

const soma = (numeros: number[]) => numeros.reduce((a, b) => a + b, 0);

export function mediana(numeros: number[]): number {
  const ordem = numeros.toSorted((a, b) => a - b);
  const meio = Math.floor(ordem.length / 2);
  const depois = ordem[meio] ?? 0;
  return ordem.length % 2 === 1
    ? depois
    : ((ordem[meio - 1] ?? 0) + depois) / 2;
}

export const taxaDeCarrinho = (
  p: Pick<ProdutoDaLoja, "carrinhos" | "visitas">,
) => (p.visitas === 0 ? 0 : p.carrinhos / p.visitas);

/** Conta desde a última venda, a entrada na loja ou a volta ao estoque. */
export function contarDiasParado(produto: ProdutoDaLoja, hoje: Date): number {
  const datas = [
    produto.entrouEm,
    produto.ultimaVenda,
    produto.voltouAoEstoqueEm,
  ].filter((data) => data !== null);
  const maisRecente = new Date(Math.max(...datas.map((d) => d.getTime())));
  return diasEntre(maisRecente, hoje);
}

export interface Parado {
  produto: ProdutoDaLoja;
  diasParado: number;
  valorParadoCentavos: number;
}

/** Os produtos parados, do maior para o menor valor. */
export function acharParados(produtos: ProdutoDaLoja[], hoje: Date): Parado[] {
  return produtos
    .map((produto) => ({
      produto,
      diasParado: contarDiasParado(produto, hoje),
      valorParadoCentavos: soma(produto.estoque) * produto.custoCentavos,
    }))
    .filter(
      ({ produto, diasParado }) =>
        soma(produto.estoque) > 0 && diasParado >= regras.diasParaParado,
    )
    .sort((a, b) => b.valorParadoCentavos - a.valorParadoCentavos);
}

/** Produtos da mesma categoria, de preço próximo, que vendem bem. */
export function acharParecidos(
  produto: ProdutoDaLoja,
  todos: ProdutoDaLoja[],
): Parecidos {
  const parecidos = todos.filter(
    (outro) =>
      outro.id !== produto.id &&
      outro.categoria === produto.categoria &&
      outro.vendas >= regras.vendasParaComparar &&
      outro.precoCentavos >=
        produto.precoCentavos * regras.precoMinimoDoParecido &&
      outro.precoCentavos <=
        produto.precoCentavos * regras.precoMaximoDoParecido,
  );
  const meio = (ler: (p: ProdutoDaLoja) => number) =>
    mediana(parecidos.map(ler));
  return {
    quantidade: parecidos.length,
    nomes: parecidos.map((p) => p.nome),
    visitas: meio((p) => p.visitas),
    taxaDeCarrinho: meio(taxaDeCarrinho),
    precoCentavos: meio((p) => p.precoCentavos),
    freteCentavos: meio((p) => p.freteCentavos),
    prazoEntregaDias: meio((p) => p.prazoEntregaDias),
    fotos: meio((p) => p.fotos),
    letrasNaDescricao: meio((p) => p.letrasNaDescricao),
  };
}

/** Descobre em que ponto o cliente desiste, ou por que não dá para saber. */
export function acharEtapa(
  produto: ProdutoDaLoja,
  parecidos: Parecidos,
): EtapaAchada {
  const parte = regras.parteQueIndicaProblema;
  if (parecidos.quantidade < regras.minimoDeParecidos) {
    return { etapa: null, falta: "poucos-parecidos" };
  }
  if (parecidos.visitas < regras.minimoDeVisitas) {
    return { etapa: null, falta: "parecidos-com-poucas-visitas" };
  }
  if (produto.visitas < parecidos.visitas * parte) {
    return { etapa: "visita", falta: null };
  }
  if (produto.visitas < regras.minimoDeVisitas) {
    return { etapa: null, falta: "poucas-visitas" };
  }
  if (taxaDeCarrinho(produto) < parecidos.taxaDeCarrinho * parte) {
    return { etapa: "carrinho", falta: null };
  }
  return produto.carrinhos >= regras.minimoDeCarrinhos
    ? { etapa: "compra", falta: null }
    : { etapa: null, falta: "poucos-carrinhos" };
}

/** As pistas da etapa, da mais importante para a menos importante. */
export function acharPistas(
  produto: ProdutoDaLoja,
  parecidos: Parecidos,
  etapa: Etapa,
  visibilidade: Visibilidade | undefined,
): Pista[] {
  const parte = regras.parteQueIndicaProblema;
  const comEstoque = produto.estoque.filter((n) => n > 0).length;
  const pistas: Record<Etapa, [Pista, boolean][]> = {
    visita: [
      ["fora-da-busca", visibilidade?.naBusca === false],
      ["fora-da-primeira-pagina", visibilidade?.naPrimeiraPagina === false],
    ],
    carrinho: [
      ["poucos-tamanhos", comEstoque < produto.estoque.length * parte],
      ["poucas-fotos", produto.fotos < parecidos.fotos * parte],
      [
        "preco-alto",
        produto.precoCentavos >
          parecidos.precoCentavos * regras.precoAcimaDosParecidos,
      ],
      [
        "sem-tabela-de-medidas",
        produto.estoque.length > 1 && !produto.temTabelaDeMedidas,
      ],
      [
        "descricao-curta",
        produto.letrasNaDescricao < parecidos.letrasNaDescricao * parte,
      ],
    ],
    compra: [
      [
        "frete-caro",
        produto.freteCentavos > produto.precoCentavos * regras.freteSobreOPreco,
      ],
      [
        "entrega-demorada",
        produto.prazoEntregaDias >=
          parecidos.prazoEntregaDias * regras.prazoSobreOsParecidos,
      ],
    ],
  };
  return pistas[etapa].filter(([, achou]) => achou).map(([pista]) => pista);
}

/**
 * O preço dos parecidos, sem passar da maior redução permitida nem ficar abaixo
 * do custo. Devolve `null` se o custo não deixar baixar.
 */
export function sugerirPreco(
  produto: Pick<ProdutoDaLoja, "precoCentavos" | "custoCentavos">,
  parecidos: Pick<Parecidos, "precoCentavos">,
): number | null {
  const sugerido = Math.max(
    Math.round(parecidos.precoCentavos),
    // O toFixed evita que 0,7 × 7990 vire 5593,000000001 e suba um centavo.
    Math.ceil(
      Number(
        (produto.precoCentavos * (1 - regras.maiorReducaoDePreco)).toFixed(4),
      ),
    ),
    produto.custoCentavos,
  );
  return sugerido < produto.precoCentavos ? sugerido : null;
}

/**
 * As respostas certas dos dados inventados.
 *
 * Só os testes podem ler este arquivo. Se o analista ou a loja lessem, o
 * sistema estaria colando na prova. O ESLint barra essa importação.
 */

export type Etapa = "visita" | "carrinho" | "compra";
export type Confianca = "alta" | "media" | "baixa";
export type Pista =
  | "fora-da-busca"
  | "fora-da-primeira-pagina"
  | "poucos-tamanhos"
  | "poucas-fotos"
  | "preco-alto"
  | "sem-tabela-de-medidas"
  | "descricao-curta"
  | "frete-caro"
  | "entrega-demorada";

export interface ProdutoParado {
  slug: string;
  diasParado: number;
  valorParadoCentavos: number;
  /** Vazio quando não há dados suficientes para concluir. */
  diagnostico: {
    etapa: Etapa;
    /** A primeira é a causa principal. */
    pistas: Pista[];
    confianca: Confianca;
  } | null;
  /** Só existe quando o preço é uma das pistas. */
  precoSugeridoCentavos?: number;
}

/** Do maior para o menor valor parado, na ordem em que devem aparecer. */
export const parados: ProdutoParado[] = [
  {
    slug: "tenis-plataforma",
    diasParado: 38,
    valorParadoCentavos: 276000,
    diagnostico: {
      etapa: "compra",
      pistas: ["frete-caro"],
      confianca: "media",
    },
  },
  {
    slug: "vestido-azul",
    diasParado: 45,
    valorParadoCentavos: 230000,
    diagnostico: {
      etapa: "carrinho",
      pistas: ["poucas-fotos", "sem-tabela-de-medidas"],
      confianca: "media",
    },
  },
  {
    slug: "camiseta-estampada-sol",
    diasParado: 52,
    valorParadoCentavos: 143000,
    diagnostico: {
      etapa: "carrinho",
      pistas: ["preco-alto"],
      confianca: "media",
    },
    // As parecidas custam R$ 49,90, mas o limite é baixar 30% de uma vez.
    precoSugeridoCentavos: 5593,
  },
  {
    slug: "bolsa-de-palha",
    diasParado: 60,
    valorParadoCentavos: 108100,
    diagnostico: {
      etapa: "visita",
      pistas: ["fora-da-primeira-pagina"],
      confianca: "media",
    },
  },
  {
    slug: "pochete-esportiva",
    diasParado: 41,
    valorParadoCentavos: 58800,
    // Só dois produtos parecidos vendem bem, e a regra pede três.
    diagnostico: null,
  },
];

/** Produtos sem vendas nos últimos 30 dias que não podem ser acusados. */
export const pegadinhas = [
  { slug: "vestido-jeans", motivo: "está esgotado" },
  { slug: "camiseta-canelada", motivo: "entrou na loja há 8 dias" },
  { slug: "tenis-cano-alto", motivo: "voltou ao estoque há 10 dias" },
];

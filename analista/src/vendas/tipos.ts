import type { Etapa } from "../robo/tipos.ts";

/** O que o analista sabe de um produto, pelo cadastro e pelos números. */
export interface ProdutoDaLoja {
  id: number;
  slug: string;
  nome: string;
  categoria: string;
  precoCentavos: number;
  custoCentavos: number;
  freteCentavos: number;
  prazoEntregaDias: number;
  fotos: number;
  /** O endereço da foto principal na loja, como "/fotos/vestido-azul-1.svg". */
  foto: string | null;
  letrasNaDescricao: number;
  temTabelaDeMedidas: boolean;
  /** O estoque de cada tamanho. Com um número só, o produto não tem tamanho. */
  estoque: number[];
  entrouEm: Date;
  voltouAoEstoqueEm: Date | null;
  ultimaVenda: Date | null;
  /** Totais do período usado nas contas. */
  visitas: number;
  carrinhos: number;
  vendas: number;
}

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

export type Confianca = "alta" | "media" | "baixa";

/** O valor do meio entre os produtos parecidos. */
export interface Parecidos {
  quantidade: number;
  nomes: string[];
  visitas: number;
  taxaDeCarrinho: number;
  precoCentavos: number;
  freteCentavos: number;
  prazoEntregaDias: number;
  fotos: number;
  letrasNaDescricao: number;
}

export type FaltaDeDados =
  | "poucos-parecidos"
  | "parecidos-com-poucas-visitas"
  | "poucas-visitas"
  | "poucos-carrinhos";

export type EtapaAchada =
  { etapa: Etapa; falta: null } | { etapa: null; falta: FaltaDeDados };

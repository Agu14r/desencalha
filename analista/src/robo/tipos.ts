export type Gravidade = "grave" | "medio" | "leve";
export type Tela = "computador" | "celular";

/** Os problemas que o robô sabe reconhecer e a gravidade de cada um. */
export const GRAVIDADES = {
  "tamanho-nao-seleciona": "grave",
  "botao-escondido": "grave",
  "carrinho-com-erro": "grave",
  "frete-com-erro": "grave",
  "pagamento-com-erro": "grave",
  "foto-quebrada": "medio",
  "preco-ausente": "medio",
  "link-quebrado": "medio",
  "busca-incompleta": "medio",
  "pagina-lenta": "medio",
  "pagina-cortada": "medio",
  "erro-de-codigo": "leve",
} as const satisfies Record<string, Gravidade>;

export type TipoDeErro = keyof typeof GRAVIDADES;

export type Etapa = "visita" | "carrinho" | "compra";

/** Em que etapa da compra cada erro grave faz o cliente desistir. */
export const ETAPA_DO_ERRO_GRAVE: Partial<Record<TipoDeErro, Etapa>> = {
  "tamanho-nao-seleciona": "carrinho",
  "botao-escondido": "carrinho",
  "carrinho-com-erro": "carrinho",
  "frete-com-erro": "compra",
  "pagamento-com-erro": "compra",
};

/** Algo que deu errado em uma tentativa. Ainda não é um erro confirmado. */
export interface Falha {
  /** Identifica o problema: a mesma falha em duas páginas tem a mesma chave. */
  chave: string;
  tipo: TipoDeErro;
  descricao: string;
  pagina: string;
  /** O slug do produto, quando a falha é de um produto só. */
  produto: string | null;
  /** O seletor do elemento com problema, para mostrar na loja. */
  alvo?: string;
}

export interface ErroEncontrado extends Falha {
  gravidade: Gravidade;
  situacao: "confirmado" | "instavel";
  telas: Tela[];
  /** O arquivo na pasta de provas: vídeo nos graves, foto nos outros. */
  prova: string;
}

/** "visto" é o que já teve um teste e ainda espera os outros. */
export type SituacaoDoProduto = "testando" | "visto" | "certo" | "erro";

/** O que o robô está fazendo agora. */
export interface Andamento {
  etapa: "percorrendo" | "testando" | "confirmando";
  feitos: number;
  /** Vazio enquanto ele ainda descobre as páginas. */
  total: number | null;
  /** Há quanto tempo o teste começou. */
  segundos: number;
  /** O último teste que começou. */
  agora: { produto: string | null; fazendo: string } | null;
  /** Como está cada produto que ele já achou. */
  produtos: Record<string, SituacaoDoProduto>;
}

export interface Visibilidade {
  naBusca: boolean;
  naPrimeiraPagina: boolean;
}

export interface ResultadoDoRobo {
  erros: ErroEncontrado[];
  /** Testes que não puderam ser concluídos. Não provam nem descartam erros. */
  inconclusos: string[];
  paginasTestadas: number;
  /** Para cada produto, se um cliente consegue encontrá-lo. */
  visibilidade: Map<string, Visibilidade>;
}

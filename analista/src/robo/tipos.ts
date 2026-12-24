export type Gravidade = "grave" | "medio" | "leve";
export type Tela = "computador" | "celular";

/** Os problemas que o robô sabe reconhecer e a gravidade de cada um. */
export const GRAVIDADES = {
  "tamanho-nao-seleciona": "grave",
  "botao-escondido": "grave",
  "botao-coberto": "grave",
  "carrinho-com-erro": "grave",
  "tamanho-trocado": "grave",
  "estoque-errado": "grave",
  "compra-travada": "grave",
  "carrinho-perde-produto": "grave",
  "valor-errado": "grave",
  "frete-com-erro": "grave",
  "pagamento-com-erro": "grave",
  "foto-quebrada": "medio",
  "preco-ausente": "medio",
  "link-quebrado": "medio",
  "busca-incompleta": "medio",
  "busca-sem-acento": "medio",
  "ordem-errada": "medio",
  "quantidade-nao-muda": "medio",
  "remover-nao-funciona": "medio",
  "preco-diferente": "medio",
  "foto-trocada": "medio",
  "ficha-errada": "medio",
  "botao-parado": "medio",
  "passo-travado": "medio",
  "categoria-errada": "medio",
  "texto-estranho": "medio",
  "texto-invisivel": "medio",
  "parte-escondida": "medio",
  "pagina-lenta": "medio",
  "pagina-cortada": "medio",
  "secao-vazia": "medio",
  "clique-coberto": "medio",
  "passo-lento": "medio",
  "aviso-ausente": "medio",
  "busca-errada": "medio",
  "contagem-errada": "medio",
  "produto-repetido": "medio",
  "link-errado": "medio",
  "foto-deformada": "medio",
  "elemento-sem-nome": "leve",
  "arquivo-com-erro": "leve",
  "erro-de-codigo": "leve",
} as const satisfies Record<string, Gravidade>;

export type TipoDeErro = keyof typeof GRAVIDADES;

export type Etapa = "visita" | "carrinho" | "compra";

/** Em que etapa da compra cada erro grave faz o cliente desistir. */
export const ETAPA_DO_ERRO_GRAVE: Partial<Record<TipoDeErro, Etapa>> = {
  "tamanho-nao-seleciona": "carrinho",
  "botao-escondido": "carrinho",
  "botao-coberto": "carrinho",
  "carrinho-com-erro": "carrinho",
  "tamanho-trocado": "compra",
  "estoque-errado": "carrinho",
  "compra-travada": "carrinho",
  "carrinho-perde-produto": "compra",
  "valor-errado": "compra",
  "frete-com-erro": "compra",
  "pagamento-com-erro": "compra",
};

/** O que quem conserta precisa saber para repetir o problema. */
export interface Tecnico {
  passos: string[];
  esperado: string;
  aconteceu: string;
  /** O que o navegador mediu, como ["Resposta", "GET /api/frete: 500"]. */
  dados: [nome: string, valor: string][];
}

/** Algo que deu errado em uma tentativa. Ainda não é um erro confirmado. */
export interface Falha {
  /** Identifica o problema: a mesma falha em duas páginas tem a mesma chave. */
  chave: string;
  tipo: TipoDeErro;
  descricao: string;
  pagina: string;
  /** O slug do produto, quando a falha é de um produto só. */
  produto: string | null;
  /** Se outro produto também falhar assim, o problema é da loja toda. */
  podeSerGeral?: true;
  /** O seletor do elemento com problema, para mostrar na loja. */
  alvo?: string;
  tecnico: Tecnico;
}

export interface ErroEncontrado extends Falha {
  gravidade: Gravidade;
  situacao: "confirmado" | "instavel";
  telas: Tela[];
  /** Em quantas das tentativas a falha apareceu. */
  vezes: number;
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

/** Com o que o robô testou. */
export interface Ambiente {
  navegador: string;
  telas: Record<Tela, string>;
}

export interface ResultadoDoRobo {
  ambiente: Ambiente;
  erros: ErroEncontrado[];
  /** Testes que não puderam ser concluídos. Não provam nem descartam erros. */
  inconclusos: string[];
  paginasTestadas: number;
  /** Para cada produto, se um cliente consegue encontrá-lo. */
  visibilidade: Map<string, Visibilidade>;
}

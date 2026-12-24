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

export type Gravidade = "grave" | "medio" | "leve";

export interface DefeitoPlantado {
  /** O nome que liga o defeito na linha DEFEITOS do .env. */
  nome: string;
  gravidade: Gravidade;
  /** Vazio quando o defeito é da loja toda. */
  produto: string | null;
  /** Um endereço em que o defeito pode ser visto. */
  pagina: string;
  oQueAcontece: string;
}

export const defeitos: DefeitoPlantado[] = [
  {
    nome: "tamanho-nao-seleciona",
    gravidade: "grave",
    produto: "vestido-longo-verde",
    pagina: "/produto/vestido-longo-verde",
    oQueAcontece: "o tamanho M tem estoque, mas não seleciona",
  },
  {
    nome: "frete-com-erro",
    gravidade: "grave",
    produto: "mochila-urbana",
    pagina: "/carrinho",
    oQueAcontece: "o frete não é calculado com a mochila no carrinho",
  },
  {
    nome: "botao-escondido-no-celular",
    gravidade: "grave",
    produto: "camiseta-listrada",
    pagina: "/produto/camiseta-listrada",
    oQueAcontece: "o botão de comprar não aparece no celular",
  },
  {
    nome: "foto-quebrada",
    gravidade: "medio",
    produto: "tenis-de-lona",
    pagina: "/produto/tenis-de-lona",
    oQueAcontece: "a foto principal não carrega",
  },
  {
    nome: "link-quebrado",
    gravidade: "medio",
    produto: null,
    pagina: "/",
    oQueAcontece: 'o link "Trocas e devoluções" do rodapé não abre',
  },
  {
    nome: "busca-incompleta",
    gravidade: "medio",
    produto: "bolsa-transversal-preta",
    pagina: "/busca?q=Bolsa+transversal+preta",
    oQueAcontece: "a busca não acha o produto pelo próprio nome",
  },
  {
    nome: "pagina-lenta",
    gravidade: "medio",
    produto: "tenis-branco-casual",
    pagina: "/produto/tenis-branco-casual",
    oQueAcontece: "a página demora mais de 4 segundos para aparecer",
  },
  {
    nome: "erro-de-codigo",
    gravidade: "leve",
    produto: "camiseta-branca-lisa",
    pagina: "/produto/camiseta-branca-lisa",
    oQueAcontece: "um erro de código acontece sem efeito visível",
  },
];

/** Os que deixam a loja funcionar, mas entregam a coisa errada. */
export const defeitosSutis: DefeitoPlantado[] = [
  {
    nome: "botao-coberto",
    gravidade: "grave",
    produto: "tenis-cano-alto",
    pagina: "/produto/tenis-cano-alto",
    oQueAcontece: "algo invisível fica na frente do botão de comprar",
  },
  {
    nome: "preco-diferente-no-carrinho",
    gravidade: "grave",
    produto: "vestido-preto-basico",
    pagina: "/carrinho",
    oQueAcontece: "o carrinho cobra R$ 10,00 a mais que a página",
  },
  {
    nome: "tamanho-trocado",
    gravidade: "grave",
    produto: "camiseta-preta-lisa",
    pagina: "/carrinho",
    oQueAcontece: "o carrinho guarda um tamanho que o cliente não escolheu",
  },
  {
    nome: "total-sem-frete",
    gravidade: "grave",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o total com frete não soma o frete",
  },
  {
    nome: "quantidade-parada",
    gravidade: "medio",
    produto: "mochila-urbana",
    pagina: "/carrinho",
    oQueAcontece: "o botão de aumentar a quantidade não muda nada",
  },
  {
    nome: "busca-exige-acento",
    gravidade: "medio",
    produto: null,
    pagina: "/busca",
    oQueAcontece: "a busca só acha palavras escritas com acento",
  },
  {
    nome: "ordem-invertida",
    gravidade: "medio",
    produto: null,
    pagina: "/categoria",
    oQueAcontece: "a ordem por menor preço começa pelo maior",
  },
  {
    nome: "preco-diferente-na-lista",
    gravidade: "medio",
    produto: "tenis-de-corrida",
    pagina: "/categoria/tenis",
    oQueAcontece: "a lista mostra R$ 10,00 a menos que a página",
  },
  {
    nome: "esgotado-com-estoque",
    gravidade: "grave",
    produto: "bolsa-tote-de-lona",
    pagina: "/produto/bolsa-tote-de-lona",
    oQueAcontece: "a página diz que acabou, mas há peças no estoque",
  },
  {
    nome: "fora-da-categoria",
    gravidade: "medio",
    produto: "camiseta-branca-lisa",
    pagina: "/categoria/camisetas",
    oQueAcontece: "o produto não aparece na categoria dele",
  },
  {
    nome: "foto-trocada",
    gravidade: "medio",
    produto: "tenis-branco-casual",
    pagina: "/produto/tenis-branco-casual",
    oQueAcontece: "a foto principal é de outro produto",
  },
  {
    nome: "frete-sem-numero",
    gravidade: "medio",
    produto: "tenis-de-lona",
    pagina: "/carrinho",
    oQueAcontece: "o frete aparece como R$ NaN",
  },
  {
    nome: "erro-ao-clicar",
    gravidade: "leve",
    produto: "camiseta-canelada",
    pagina: "/produto/camiseta-canelada",
    oQueAcontece: "um erro de código acontece ao escolher o tamanho",
  },
  {
    nome: "preco-invisivel",
    gravidade: "medio",
    produto: "vestido-longo-verde",
    pagina: "/produto/vestido-longo-verde",
    oQueAcontece: "o preço tem a cor do fundo",
  },
  {
    nome: "carrinho-de-um-so",
    gravidade: "grave",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o segundo produto tira o primeiro do carrinho",
  },
  {
    nome: "remover-parado",
    gravidade: "medio",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o botão de remover não tira o produto",
  },
  {
    nome: "menu-escondido-no-celular",
    gravidade: "medio",
    produto: null,
    pagina: "/",
    oQueAcontece: "o menu de categorias não aparece no celular",
  },
  {
    nome: "nome-errado",
    gravidade: "medio",
    produto: "vestido-floral",
    pagina: "/produto/vestido-floral",
    oQueAcontece: "a página chama o produto por outro nome",
  },
  {
    nome: "descricao-vazia",
    gravidade: "medio",
    produto: "mochila-urbana",
    pagina: "/produto/mochila-urbana",
    oQueAcontece: "a descrição não aparece",
  },
  {
    nome: "medidas-trocadas",
    gravidade: "medio",
    produto: "camiseta-listrada",
    pagina: "/produto/camiseta-listrada",
    oQueAcontece: "a tabela de medidas é de outro produto",
  },
  {
    nome: "selo-falso",
    gravidade: "medio",
    produto: "bolsa-transversal-preta",
    pagina: "/categoria/bolsas",
    oQueAcontece: "a lista diz que acabou, mas há peças no estoque",
  },
  {
    nome: "comprar-desativado",
    gravidade: "grave",
    produto: "camiseta-branca-lisa",
    pagina: "/produto/camiseta-branca-lisa",
    oQueAcontece: "o botão de comprar aparece, mas não aceita o clique",
  },
  {
    nome: "sem-limite",
    gravidade: "grave",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o carrinho aceita mais peças do que há no estoque",
  },
  {
    nome: "lupa-parada",
    gravidade: "medio",
    produto: null,
    pagina: "/",
    oQueAcontece: "o botão da busca não faz nada",
  },
  {
    nome: "volta-quebrada",
    gravidade: "medio",
    produto: null,
    pagina: "/pagamento",
    oQueAcontece: "o link que volta para o carrinho não abre",
  },
  {
    nome: "carrinho-largo",
    gravidade: "medio",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o carrinho passa da largura do celular",
  },
  {
    nome: "frete-so-em-sp",
    gravidade: "grave",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o frete só é calculado para São Paulo",
  },
  {
    nome: "esvazia-ao-recarregar",
    gravidade: "grave",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o carrinho esvazia quando a página é recarregada",
  },
  {
    nome: "frete-maior-no-pagamento",
    gravidade: "grave",
    produto: "tenis-branco-casual",
    pagina: "/pagamento",
    oQueAcontece: "o pagamento cobra um frete maior que o do carrinho",
  },
  {
    nome: "frete-lento",
    gravidade: "medio",
    produto: "tenis-de-corrida",
    pagina: "/carrinho",
    oQueAcontece: "o frete demora 5 segundos para aparecer",
  },
  {
    nome: "vitrine-vazia",
    gravidade: "medio",
    produto: null,
    pagina: "/",
    oQueAcontece: "a área dos mais vendidos aparece sem nenhum produto",
  },
  {
    nome: "icone-sem-numero",
    gravidade: "medio",
    produto: null,
    pagina: "/carrinho",
    oQueAcontece: "o ícone do carrinho não diz quantas peças há",
  },
  {
    nome: "menu-trocado",
    gravidade: "medio",
    produto: null,
    pagina: "/",
    oQueAcontece: "o link de uma categoria abre outra",
  },
  {
    nome: "foto-esticada",
    gravidade: "medio",
    produto: "vestido-preto-basico",
    pagina: "/produto/vestido-preto-basico",
    oQueAcontece: "a foto principal aparece achatada",
  },
  {
    nome: "busca-sem-aviso",
    gravidade: "medio",
    produto: null,
    pagina: "/busca",
    oQueAcontece: "a busca sem resultado não avisa o cliente",
  },
  {
    nome: "carrinho-sem-tamanho",
    gravidade: "medio",
    produto: "vestido-floral",
    pagina: "/carrinho",
    oQueAcontece: "o carrinho não mostra o tamanho escolhido",
  },
  {
    nome: "perdido-sem-saida",
    gravidade: "medio",
    produto: null,
    pagina: "/produto/nao-existe-mesmo",
    oQueAcontece: "o botão da página não encontrada não leva a lugar nenhum",
  },
  {
    nome: "coluna-sem-titulo",
    gravidade: "medio",
    produto: null,
    pagina: "/produto",
    oQueAcontece: "a tabela de medidas não diz o que é cada coluna",
  },
  {
    nome: "contagem-sem-palavra",
    gravidade: "medio",
    produto: null,
    pagina: "/categoria",
    oQueAcontece: "a categoria mostra um número sem dizer que são produtos",
  },
];

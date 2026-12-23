import { diasAntes } from "./data-de-referencia.ts";

export type Desenho = "vestido" | "camiseta" | "tenis" | "bolsa";

export interface ProdutoInventado {
  nome: string;
  slug: string;
  descricao: string;
  precoCentavos: number;
  custoCentavos: number;
  freteCentavos: number;
  prazoEntregaDias: number;
  tabelaMedidas: string | null;
  entrouEm: Date;
  voltouAoEstoqueEm: Date | null;
  /** Quantidade em estoque de cada tamanho. */
  estoque: Record<string, number>;
  quantidadeFotos: number;
  /** Cor usada no desenho das fotos. */
  cor: string;
}

export interface CategoriaInventada {
  nome: string;
  slug: string;
  desenho: Desenho;
  produtos: ProdutoInventado[];
}

const MEDIDAS_VESTIDO =
  "P: busto 88 cm, cintura 70 cm | M: busto 94 cm, cintura 76 cm | G: busto 100 cm, cintura 82 cm";
const MEDIDAS_CAMISETA =
  "P: peito 96 cm, altura 68 cm | M: peito 102 cm, altura 71 cm | G: peito 108 cm, altura 74 cm";
const MEDIDAS_TENIS = "37: 24,5 cm | 38: 25 cm | 39: 26 cm | 40: 26,5 cm";

export const categorias: CategoriaInventada[] = [
  {
    nome: "Vestidos",
    slug: "vestidos",
    desenho: "vestido",
    produtos: [
      {
        nome: "Vestido azul",
        slug: "vestido-azul",
        descricao:
          "Vestido midi azul em viscose, com decote V, mangas curtas e saia levemente rodada. Tecido leve e fresco, bom para o dia a dia.",
        precoCentavos: 12900,
        custoCentavos: 5000,
        freteCentavos: 1590,
        prazoEntregaDias: 5,
        tabelaMedidas: null,
        entrouEm: diasAntes(160),
        voltouAoEstoqueEm: null,
        estoque: { P: 14, M: 18, G: 14 },
        quantidadeFotos: 1,
        cor: "#2f5fb3",
      },
      {
        nome: "Vestido floral",
        slug: "vestido-floral",
        descricao:
          "Vestido curto com estampa floral, alças reguláveis e elástico nas costas. Tem forro e bolsos laterais discretos. Bom para dias quentes.",
        precoCentavos: 11900,
        custoCentavos: 4800,
        freteCentavos: 1590,
        prazoEntregaDias: 5,
        tabelaMedidas: MEDIDAS_VESTIDO,
        entrouEm: diasAntes(210),
        voltouAoEstoqueEm: null,
        estoque: { P: 9, M: 12, G: 7 },
        quantidadeFotos: 5,
        cor: "#d8668c",
      },
      {
        nome: "Vestido preto básico",
        slug: "vestido-preto-basico",
        descricao:
          "Vestido preto de malha com elastano, corte reto e comprimento no joelho. Não amassa com facilidade e combina com tênis ou salto.",
        precoCentavos: 10900,
        custoCentavos: 4500,
        freteCentavos: 1590,
        prazoEntregaDias: 4,
        tabelaMedidas: MEDIDAS_VESTIDO,
        entrouEm: diasAntes(300),
        voltouAoEstoqueEm: null,
        estoque: { P: 15, M: 21, G: 13 },
        quantidadeFotos: 5,
        cor: "#2b2b30",
      },
      {
        nome: "Vestido longo verde",
        slug: "vestido-longo-verde",
        descricao:
          "Vestido longo verde em crepe, com fenda lateral e faixa para marcar a cintura. Caimento solto, bom para festas durante o dia.",
        precoCentavos: 15900,
        custoCentavos: 7000,
        freteCentavos: 1890,
        prazoEntregaDias: 6,
        tabelaMedidas: MEDIDAS_VESTIDO,
        entrouEm: diasAntes(120),
        voltouAoEstoqueEm: null,
        estoque: { P: 6, M: 8, G: 5 },
        quantidadeFotos: 5,
        cor: "#3f7d5a",
      },
      {
        nome: "Vestido jeans",
        slug: "vestido-jeans",
        descricao:
          "Vestido jeans com botões na frente, gola e bolsos no peito. Jeans macio, já lavado, que não solta tinta nas primeiras lavagens.",
        precoCentavos: 13900,
        custoCentavos: 6200,
        freteCentavos: 1890,
        prazoEntregaDias: 5,
        tabelaMedidas: MEDIDAS_VESTIDO,
        entrouEm: diasAntes(180),
        voltouAoEstoqueEm: null,
        estoque: { P: 0, M: 0, G: 0 },
        quantidadeFotos: 4,
        cor: "#5b7fa6",
      },
    ],
  },
  {
    nome: "Camisetas",
    slug: "camisetas",
    desenho: "camiseta",
    produtos: [
      {
        nome: "Camiseta branca lisa",
        slug: "camiseta-branca-lisa",
        descricao:
          "Camiseta branca de algodão penteado, com gola redonda reforçada. Malha encorpada, que não fica transparente nem torce na lavagem.",
        precoCentavos: 4990,
        custoCentavos: 1900,
        freteCentavos: 890,
        prazoEntregaDias: 4,
        tabelaMedidas: MEDIDAS_CAMISETA,
        entrouEm: diasAntes(320),
        voltouAoEstoqueEm: null,
        estoque: { P: 24, M: 31, G: 22 },
        quantidadeFotos: 4,
        cor: "#e9e9e4",
      },
      {
        nome: "Camiseta preta lisa",
        slug: "camiseta-preta-lisa",
        descricao:
          "Camiseta preta de algodão penteado, com gola redonda reforçada. A cor resiste às lavagens, e a modelagem é reta e confortável.",
        precoCentavos: 4990,
        custoCentavos: 1900,
        freteCentavos: 890,
        prazoEntregaDias: 4,
        tabelaMedidas: MEDIDAS_CAMISETA,
        entrouEm: diasAntes(320),
        voltouAoEstoqueEm: null,
        estoque: { P: 20, M: 28, G: 19 },
        quantidadeFotos: 4,
        cor: "#26262b",
      },
      {
        nome: "Camiseta listrada",
        slug: "camiseta-listrada",
        descricao:
          "Camiseta listrada em malha leve de algodão, com gola redonda e mangas curtas. As listras são tecidas no fio, por isso não desbotam.",
        precoCentavos: 5490,
        custoCentavos: 2200,
        freteCentavos: 890,
        prazoEntregaDias: 5,
        tabelaMedidas: MEDIDAS_CAMISETA,
        entrouEm: diasAntes(200),
        voltouAoEstoqueEm: null,
        estoque: { P: 11, M: 16, G: 9 },
        quantidadeFotos: 5,
        cor: "#4a6c8c",
      },
      {
        nome: "Camiseta estampada sol",
        slug: "camiseta-estampada-sol",
        descricao:
          "Camiseta de algodão com estampa de sol na frente, feita em serigrafia. Modelagem reta, gola redonda e toque macio desde o primeiro uso.",
        precoCentavos: 7990,
        custoCentavos: 2600,
        freteCentavos: 890,
        prazoEntregaDias: 5,
        tabelaMedidas: MEDIDAS_CAMISETA,
        entrouEm: diasAntes(140),
        voltouAoEstoqueEm: null,
        estoque: { P: 18, M: 22, G: 15 },
        quantidadeFotos: 5,
        cor: "#e0a52f",
      },
      {
        nome: "Camiseta canelada",
        slug: "camiseta-canelada",
        descricao:
          "Camiseta canelada com elastano, justa ao corpo e com mangas curtas. A malha acompanha o movimento e volta ao formato depois de lavar.",
        precoCentavos: 5990,
        custoCentavos: 2400,
        freteCentavos: 890,
        prazoEntregaDias: 4,
        tabelaMedidas: MEDIDAS_CAMISETA,
        entrouEm: diasAntes(8),
        voltouAoEstoqueEm: null,
        estoque: { P: 15, M: 15, G: 15 },
        quantidadeFotos: 5,
        cor: "#a9745b",
      },
    ],
  },
  {
    nome: "Tênis",
    slug: "tenis",
    desenho: "tenis",
    produtos: [
      {
        nome: "Tênis branco casual",
        slug: "tenis-branco-casual",
        descricao:
          "Tênis branco casual em material sintético fácil de limpar, com palmilha macia e solado de borracha. Vai bem com jeans e vestido.",
        precoCentavos: 18900,
        custoCentavos: 8500,
        freteCentavos: 2290,
        prazoEntregaDias: 6,
        tabelaMedidas: MEDIDAS_TENIS,
        entrouEm: diasAntes(260),
        voltouAoEstoqueEm: null,
        estoque: { "37": 8, "38": 11, "39": 10, "40": 7 },
        quantidadeFotos: 5,
        cor: "#dcdcd6",
      },
      {
        nome: "Tênis de corrida",
        slug: "tenis-de-corrida",
        descricao:
          "Tênis de corrida leve, com cabedal em tela que deixa o pé respirar e entressola que amortece o impacto. Bom para treinos no asfalto.",
        precoCentavos: 24900,
        custoCentavos: 12000,
        freteCentavos: 2290,
        prazoEntregaDias: 6,
        tabelaMedidas: MEDIDAS_TENIS,
        entrouEm: diasAntes(190),
        voltouAoEstoqueEm: null,
        estoque: { "37": 5, "38": 9, "39": 9, "40": 6 },
        quantidadeFotos: 5,
        cor: "#e2603c",
      },
      {
        nome: "Tênis de lona",
        slug: "tenis-de-lona",
        descricao:
          "Tênis de lona com cano baixo, cadarço de algodão e biqueira de borracha. Modelo clássico, leve, que pode ser lavado à mão sem deformar.",
        precoCentavos: 14900,
        custoCentavos: 6400,
        freteCentavos: 2190,
        prazoEntregaDias: 5,
        tabelaMedidas: MEDIDAS_TENIS,
        entrouEm: diasAntes(280),
        voltouAoEstoqueEm: null,
        estoque: { "37": 10, "38": 13, "39": 12, "40": 9 },
        quantidadeFotos: 4,
        cor: "#a83a3a",
      },
      {
        nome: "Tênis plataforma",
        slug: "tenis-plataforma",
        descricao:
          "Tênis com plataforma de 4 cm em borracha leve, cabedal sintético e palmilha macia. Dá altura sem perder o conforto para caminhar.",
        precoCentavos: 19900,
        custoCentavos: 9200,
        freteCentavos: 5990,
        prazoEntregaDias: 6,
        tabelaMedidas: MEDIDAS_TENIS,
        entrouEm: diasAntes(150),
        voltouAoEstoqueEm: null,
        estoque: { "37": 7, "38": 9, "39": 8, "40": 6 },
        quantidadeFotos: 5,
        cor: "#8b6bb1",
      },
      {
        nome: "Tênis cano alto",
        slug: "tenis-cano-alto",
        descricao:
          "Tênis de cano alto com fecho de cadarço, forro acolchoado no tornozelo e solado antiderrapante. Firme no pé e quente nos dias frios.",
        precoCentavos: 21900,
        custoCentavos: 10500,
        freteCentavos: 2290,
        prazoEntregaDias: 6,
        tabelaMedidas: MEDIDAS_TENIS,
        entrouEm: diasAntes(230),
        voltouAoEstoqueEm: diasAntes(10),
        estoque: { "37": 6, "38": 6, "39": 6, "40": 6 },
        quantidadeFotos: 5,
        cor: "#3d4a5c",
      },
    ],
  },
  {
    nome: "Bolsas",
    slug: "bolsas",
    desenho: "bolsa",
    produtos: [
      {
        nome: "Bolsa tote de lona",
        slug: "bolsa-tote-de-lona",
        descricao:
          "Bolsa tote em lona grossa, com alças largas e bolso interno com zíper. Cabe um notebook de 14 polegadas, um caderno e uma garrafa.",
        precoCentavos: 8900,
        custoCentavos: 3600,
        freteCentavos: 1490,
        prazoEntregaDias: 5,
        tabelaMedidas: null,
        entrouEm: diasAntes(170),
        voltouAoEstoqueEm: null,
        estoque: { Único: 34 },
        quantidadeFotos: 5,
        cor: "#c9b18a",
      },
      {
        nome: "Bolsa transversal preta",
        slug: "bolsa-transversal-preta",
        descricao:
          "Bolsa transversal preta em material sintético, com alça regulável e três divisões. Tamanho bom para celular, carteira e chaves.",
        precoCentavos: 9900,
        custoCentavos: 4200,
        freteCentavos: 1490,
        prazoEntregaDias: 5,
        tabelaMedidas: null,
        entrouEm: diasAntes(220),
        voltouAoEstoqueEm: null,
        estoque: { Único: 27 },
        quantidadeFotos: 5,
        cor: "#2d2a2e",
      },
      {
        nome: "Mochila urbana",
        slug: "mochila-urbana",
        descricao:
          "Mochila urbana resistente a respingos, com divisão acolchoada para notebook e bolso escondido nas costas. Alças largas e reguláveis.",
        precoCentavos: 13900,
        custoCentavos: 6500,
        freteCentavos: 1990,
        prazoEntregaDias: 6,
        tabelaMedidas: null,
        entrouEm: diasAntes(130),
        voltouAoEstoqueEm: null,
        estoque: { Único: 19 },
        quantidadeFotos: 5,
        cor: "#4c6656",
      },
      {
        nome: "Bolsa de palha",
        slug: "bolsa-de-palha",
        descricao:
          "Bolsa de palha trançada à mão, com forro de algodão e fecho de botão. Leve e espaçosa, boa para a praia, a feira ou um passeio.",
        precoCentavos: 10900,
        custoCentavos: 4700,
        freteCentavos: 1690,
        prazoEntregaDias: 6,
        tabelaMedidas: null,
        entrouEm: diasAntes(310),
        voltouAoEstoqueEm: null,
        estoque: { Único: 23 },
        quantidadeFotos: 5,
        cor: "#d6b25e",
      },
      {
        nome: "Pochete esportiva",
        slug: "pochete-esportiva",
        descricao:
          "Pochete esportiva com cinto regulável, dois bolsos com zíper e tecido que seca rápido. Fica firme no corpo durante a corrida.",
        precoCentavos: 6900,
        custoCentavos: 2800,
        freteCentavos: 1190,
        prazoEntregaDias: 4,
        tabelaMedidas: null,
        entrouEm: diasAntes(95),
        voltouAoEstoqueEm: null,
        estoque: { Único: 21 },
        quantidadeFotos: 4,
        cor: "#c65174",
      },
    ],
  },
];

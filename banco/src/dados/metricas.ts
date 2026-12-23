import { diasAntes } from "./data-de-referencia.ts";

/**
 * Os totais de um produto entre dois dias, contados para trás a partir da data
 * de referência: `de: 30, ate: 1` são os últimos 30 dias.
 */
export interface Periodo {
  de: number;
  ate: number;
  visitas: number;
  carrinhos: number;
  vendas: number;
}

export interface Metrica {
  dia: Date;
  visitas: number;
  carrinhos: number;
  vendas: number;
}

const periodo = (
  de: number,
  ate: number,
  visitas: number,
  carrinhos: number,
  vendas: number,
): Periodo => ({ de, ate, visitas, carrinhos, vendas });

/** Os períodos de cada produto, do mais antigo para o mais recente. */
export const historico: Record<string, Periodo[]> = {
  // Vestidos
  "vestido-azul": [
    periodo(90, 45, 470, 5, 2),
    periodo(44, 31, 150, 1, 0),
    periodo(30, 1, 320, 2, 0),
  ],
  "vestido-floral": [periodo(90, 31, 600, 36, 15), periodo(30, 1, 310, 19, 8)],
  "vestido-preto-basico": [
    periodo(90, 31, 570, 34, 14),
    periodo(30, 1, 290, 17, 7),
  ],
  "vestido-longo-verde": [
    periodo(90, 31, 470, 28, 10),
    periodo(30, 1, 240, 15, 5),
  ],
  "vestido-jeans": [periodo(90, 35, 520, 32, 14), periodo(34, 1, 130, 0, 0)],

  // Camisetas
  "camiseta-branca-lisa": [
    periodo(90, 31, 830, 66, 29),
    periodo(30, 1, 420, 34, 15),
  ],
  "camiseta-preta-lisa": [
    periodo(90, 31, 750, 60, 26),
    periodo(30, 1, 380, 30, 13),
  ],
  "camiseta-listrada": [
    periodo(90, 31, 510, 39, 16),
    periodo(30, 1, 260, 20, 8),
  ],
  "camiseta-estampada-sol": [
    periodo(90, 52, 400, 11, 3),
    periodo(51, 31, 210, 5, 0),
    periodo(30, 1, 300, 8, 0),
  ],
  "camiseta-canelada": [periodo(8, 1, 70, 3, 0)],

  // Tênis
  "tenis-branco-casual": [
    periodo(90, 31, 660, 39, 15),
    periodo(30, 1, 340, 20, 8),
  ],
  "tenis-de-corrida": [
    periodo(90, 31, 590, 34, 12),
    periodo(30, 1, 300, 17, 6),
  ],
  "tenis-de-lona": [periodo(90, 31, 550, 35, 14), periodo(30, 1, 280, 18, 7)],
  "tenis-plataforma": [
    periodo(90, 38, 540, 33, 2),
    periodo(37, 31, 72, 4, 0),
    periodo(30, 1, 310, 19, 0),
  ],
  "tenis-cano-alto": [
    periodo(90, 60, 310, 19, 8),
    periodo(59, 11, 190, 0, 0),
    periodo(10, 1, 90, 4, 0),
  ],

  // Bolsas
  "bolsa-tote-de-lona": [
    periodo(90, 31, 510, 33, 17),
    periodo(30, 1, 260, 17, 9),
  ],
  "bolsa-transversal-preta": [
    periodo(90, 31, 590, 39, 19),
    periodo(30, 1, 300, 20, 10),
  ],
  "mochila-urbana": [periodo(90, 31, 470, 27, 11), periodo(30, 1, 240, 14, 6)],
  "bolsa-de-palha": [
    periodo(90, 60, 60, 4, 1),
    periodo(59, 31, 45, 2, 0),
    periodo(30, 1, 45, 3, 0),
  ],
  "pochete-esportiva": [
    periodo(90, 41, 160, 8, 2),
    periodo(40, 31, 30, 1, 0),
    periodo(30, 1, 90, 4, 0),
  ],
};

/** A loja recebe mais gente no fim de semana. Começa no domingo. */
const PESO_DO_DIA = [1.4, 0.9, 0.8, 0.9, 1, 1.1, 1.5];

const soma = (numeros: number[]) => numeros.reduce((a, b) => a + b, 0);

/**
 * Espalha `total` entre as posições, na proporção dos pesos, sem perder nem
 * criar nenhuma unidade. Uma posição só recebe algo se tiver peso, e a última
 * posição com peso sempre recebe a última unidade.
 */
export function distribuir(total: number, pesos: number[]): number[] {
  const somaDosPesos = soma(pesos);
  const ultima = pesos.findLastIndex((peso) => peso > 0);
  let acumulado = 0;
  let entregue = 0;
  return pesos.map((peso, i) => {
    acumulado += peso;
    // Na última posição, usa o total exato para fugir de arredondamentos.
    const ateAqui =
      i >= ultima ? total : Math.floor((total * acumulado) / somaDosPesos);
    const parte = ateAqui - entregue;
    entregue = ateAqui;
    return parte;
  });
}

function detalhar({ de, ate, ...totais }: Periodo): Metrica[] {
  const dias = Array.from({ length: de - ate + 1 }, (_, i) =>
    diasAntes(de - i),
  );
  const visitas = distribuir(
    totais.visitas,
    dias.map((dia) => PESO_DO_DIA[dia.getUTCDay()] ?? 1),
  );
  // Os carrinhos saem das visitas, e as vendas, dos carrinhos. Assim, nenhum
  // dia tem mais vendas do que carrinhos nem mais carrinhos do que visitas.
  // Em um período com vendas, a última sempre cai no último dia.
  const carrinhos = distribuir(totais.carrinhos, visitas);
  const vendas = distribuir(totais.vendas, carrinhos);

  return dias.map((dia, i) => ({
    dia,
    visitas: visitas[i] ?? 0,
    carrinhos: carrinhos[i] ?? 0,
    vendas: vendas[i] ?? 0,
  }));
}

/** Os números de cada dia do produto, do mais antigo para o mais recente. */
export function metricasDoProduto(slug: string): Metrica[] {
  const periodos = historico[slug];
  if (!periodos) throw new Error(`Não há histórico para "${slug}".`);
  return periodos.flatMap(detalhar);
}

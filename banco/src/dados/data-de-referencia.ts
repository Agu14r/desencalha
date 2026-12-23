/**
 * O "hoje" dos dados inventados. É fixo para que as análises deem sempre o
 * mesmo resultado, não importa em que dia o projeto rode.
 */
export const DATA_DE_REFERENCIA = new Date("2026-12-01T00:00:00Z");

const UM_DIA = 24 * 60 * 60 * 1000;

/** A data que caiu `dias` dias antes da data de referência. */
export function diasAntes(dias: number): Date {
  return new Date(DATA_DE_REFERENCIA.getTime() - dias * UM_DIA);
}

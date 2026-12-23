const UM_DIA = 24 * 60 * 60 * 1000;

export const somarDias = (data: Date, dias: number) =>
  new Date(data.getTime() + dias * UM_DIA);

export const diasEntre = (inicio: Date, fim: Date) =>
  Math.round((fim.getTime() - inicio.getTime()) / UM_DIA);

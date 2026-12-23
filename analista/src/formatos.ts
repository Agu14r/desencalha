const reais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const porcentagem = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
// As datas do banco não têm hora. Em UTC, elas não pulam para o dia anterior.
const data = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeZone: "UTC",
});

export const emReais = (centavos: number) => reais.format(centavos / 100);
export const emPorcentagem = (parte: number) => porcentagem.format(parte);
export const emNumero = (valor: number) => numero.format(valor);
export const porExtenso = (dia: Date) => data.format(dia);

/** contar(1, "erro", "erros") vira "1 erro". */
export const contar = (n: number, um: string, varios: string) =>
  `${emNumero(n)} ${n === 1 ? um : varios}`;

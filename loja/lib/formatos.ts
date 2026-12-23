const reais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** 12900 vira "R$ 129,00". */
export const formatarPreco = (centavos: number) => reais.format(centavos / 100);

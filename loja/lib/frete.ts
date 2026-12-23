export interface Frete {
  valorCentavos: number;
  prazoDias: number;
}

/** Lê um CEP com ou sem hífen e devolve só os números, ou `null`. */
export function lerCep(valor: string | null): string | null {
  const limpo = (valor ?? "").trim();
  return /^\d{5}-?\d{3}$/.test(limpo) ? limpo.replace("-", "") : null;
}

/** Põe o hífen enquanto a pessoa digita: "01310100" vira "01310-100". */
export function escreverCep(texto: string): string {
  const numeros = texto.replace(/\D/g, "").slice(0, 8);
  return numeros.length > 5
    ? `${numeros.slice(0, 5)}-${numeros.slice(5)}`
    : numeros;
}

/**
 * Tudo vai em um pacote só: vale o maior frete e o maior prazo. Nesta loja de
 * demonstração, o frete não muda com a região.
 */
export function juntarFretes(fretes: Frete[]): Frete {
  return {
    valorCentavos: Math.max(0, ...fretes.map((f) => f.valorCentavos)),
    prazoDias: Math.max(0, ...fretes.map((f) => f.prazoDias)),
  };
}

export interface Frete {
  valorCentavos: number;
  prazoDias: number;
}

/** Lê um CEP com ou sem hífen e devolve só os números, ou `null`. */
export function lerCep(valor: string | null): string | null {
  const limpo = (valor ?? "").trim();
  return /^\d{5}-?\d{3}$/.test(limpo) ? limpo.replace("-", "") : null;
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

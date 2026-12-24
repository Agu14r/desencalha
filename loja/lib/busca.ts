import { estaLigado } from "./defeitos.ts";

export const TAMANHO_MAXIMO_DA_BUSCA = 80;

/** Tira acentos e maiúsculas: "Tênis" vira "tenis". */
const simplificar = (texto: string) =>
  estaLigado("busca-exige-acento")
    ? texto.toLowerCase()
    : texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Tira o "s" do fim, para "camisetas pretas" achar "Camiseta preta". */
const tirarPlural = (palavra: string) =>
  palavra.length > 3 ? palavra.replace(/s$/, "") : palavra;

/** Lê o que a pessoa buscou no endereço da página. */
export function lerBusca(valor: string | string[] | undefined): string {
  if (typeof valor !== "string") return "";
  return valor.trim().replace(/\s+/g, " ").slice(0, TAMANHO_MAXIMO_DA_BUSCA);
}

/** Diz se o texto tem todas as palavras da busca, em qualquer ordem. */
export function combina(texto: string, busca: string): boolean {
  const alvo = simplificar(texto);
  const palavras = simplificar(busca).split(/\s+/).filter(Boolean);
  return (
    palavras.length > 0 &&
    palavras.every((palavra) => alvo.includes(tirarPlural(palavra)))
  );
}

export const ORDENS = {
  novidades: "Novidades",
  "menor-preco": "Menor preço",
  "maior-preco": "Maior preço",
} as const;

export type Ordem = keyof typeof ORDENS;

/** Lê o "?ordem=" do endereço. O que não existe vira "novidades". */
export const lerOrdem = (texto: string | string[] | undefined): Ordem =>
  typeof texto === "string" && Object.hasOwn(ORDENS, texto)
    ? (texto as Ordem)
    : "novidades";

/** O endereço de uma página da categoria, sem repetir o que já é o normal. */
export function enderecoDaPagina(base: string, pagina: number, ordem: Ordem) {
  const partes = new URLSearchParams();
  if (pagina > 1) partes.set("pagina", String(pagina));
  if (ordem !== "novidades") partes.set("ordem", ordem);
  return partes.size > 0 ? `${base}?${partes}` : base;
}

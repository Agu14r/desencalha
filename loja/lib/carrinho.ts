// As regras do carrinho, sem cookie nem banco, para serem fáceis de testar.

import { estaLigado } from "./defeitos.ts";

export interface Item {
  /** A variação é o produto em um tamanho. */
  variacaoId: number;
  quantidade: number;
}

export const MAXIMO_POR_ITEM = 10;
const MAXIMO_DE_ITENS = 30;
const MAIOR_ID = 2 ** 31 - 1;

/** Lê um número inteiro positivo. Devolve `null` para qualquer outra coisa. */
export function lerInteiro(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d{0,9}$/.test(valor)) return null;
  const numero = Number(valor);
  return numero <= MAIOR_ID ? numero : null;
}

/** Quantas unidades dá para pedir, dado o estoque. */
export const limitePorItem = (estoque: number) =>
  estaLigado("sem-limite") && estoque > 0
    ? MAXIMO_POR_ITEM
    : Math.min(estoque, MAXIMO_POR_ITEM);

/**
 * Lê o texto do cookie, como "12:2,15:1". A pessoa pode alterar o cookie, então
 * tudo que não fizer sentido é ignorado.
 */
export function lerCarrinho(texto: string | undefined): Item[] {
  const quantidades = new Map<number, number>();
  for (const parte of (texto ?? "").split(",").slice(0, MAXIMO_DE_ITENS)) {
    const [id, quantidade, ...resto] = parte.split(":").map(lerInteiro);
    if (!id || !quantidade || resto.length > 0) continue;
    quantidades.set(id, Math.min(quantidade, MAXIMO_POR_ITEM));
  }
  return Array.from(quantidades, ([variacaoId, quantidade]) => ({
    variacaoId,
    quantidade,
  }));
}

export const escreverCarrinho = (itens: Item[]) =>
  itens.map((i) => `${i.variacaoId}:${i.quantidade}`).join(",");

export const quantidadeDe = (itens: Item[], variacaoId: number) =>
  itens.find((i) => i.variacaoId === variacaoId)?.quantidade ?? 0;

/** Define a quantidade de um item. Com zero, o item sai do carrinho. */
export function definirQuantidade(
  itens: Item[],
  variacaoId: number,
  quantidade: number,
): Item[] {
  const novo = { variacaoId, quantidade };
  const existe = itens.some((i) => i.variacaoId === variacaoId);
  const mudados = existe
    ? itens.map((i) => (i.variacaoId === variacaoId ? novo : i))
    : [...itens, novo];
  return mudados.filter((i) => i.quantidade > 0);
}

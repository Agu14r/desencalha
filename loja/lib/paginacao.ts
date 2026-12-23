export const PRODUTOS_POR_PAGINA = 4;

/** Lê o número da página do endereço. Devolve `null` se não for válido. */
export function lerPagina(valor: string | string[] | undefined): number | null {
  if (valor === undefined) return 1;
  if (typeof valor !== "string" || !/^[1-9]\d{0,3}$/.test(valor)) return null;
  return Number(valor);
}

/** Uma categoria vazia ainda tem uma página. */
export const contarPaginas = (produtos: number) =>
  Math.max(1, Math.ceil(produtos / PRODUTOS_POR_PAGINA));

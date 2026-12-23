/** Faz a tarefa com cada item, no máximo `limite` ao mesmo tempo. */
export async function emParalelo<Item, Resultado>(
  itens: readonly Item[],
  limite: number,
  tarefa: (item: Item) => Promise<Resultado>,
): Promise<Resultado[]> {
  const resultados = new Array<Resultado>(itens.length);
  const fila = itens.entries();
  await Promise.all(
    Array.from({ length: Math.min(limite, itens.length) }, async () => {
      // Todos os trabalhadores tiram itens da mesma fila.
      for (const [i, item] of fila) resultados[i] = await tarefa(item);
    }),
  );
  return resultados;
}

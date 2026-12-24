// O que a loja deveria mostrar. O robô compara isto com o que o cliente vê, e
// assim acha diferenças em que ninguém pensou antes.

export interface ProdutoDoCadastro {
  nome: string;
  precoCentavos: number;
  /** O slug da categoria. */
  categoria: string;
  /** O endereço da foto principal. */
  foto: string | null;
  /** Quantas peças há de cada tamanho. */
  estoque: ReadonlyMap<string, number>;
}

/** Os produtos, pelo slug. Vazio, o robô não compara nada. */
export type Cadastro = ReadonlyMap<string, ProdutoDoCadastro>;

const pecas = (quantas: number) =>
  quantas === 1 ? "1 peça" : `${quantas} peças`;

/**
 * Compara os tamanhos que a página vende com o estoque. Um produto sem tamanhos
 * vem com o mapa vazio, e só importa se ele está à venda.
 */
export function compararEstoque(
  estoque: ReadonlyMap<string, number>,
  tamanhos: ReadonlyMap<string, boolean>,
  aVenda: boolean,
): string | null {
  const total = [...estoque.values()].reduce((soma, n) => soma + n, 0);
  const vende =
    aVenda && (tamanhos.size === 0 || [...tamanhos.values()].includes(true));
  if (!vende) {
    return total > 0
      ? `O produto aparece esgotado, mas tem ${pecas(total)} no estoque`
      : null;
  }
  if (total === 0) return "O produto está à venda sem estoque";
  if (tamanhos.size === 0) return null;
  for (const [tamanho, quantas] of estoque) {
    const disponivel = tamanhos.get(tamanho);
    if (disponivel === undefined && quantas > 0)
      return `O tamanho ${tamanho} não aparece, mas tem ${pecas(quantas)} no estoque`;
    if (disponivel === false && quantas > 0)
      return `O tamanho ${tamanho} aparece esgotado, mas tem ${pecas(quantas)} no estoque`;
    if (disponivel && quantas === 0)
      return `O tamanho ${tamanho} está à venda sem estoque`;
  }
  return null;
}

/** Quem falta e quem sobra em uma categoria. */
export function compararCategoria(
  cadastro: Cadastro,
  categoria: string,
  naLoja: ReadonlySet<string>,
): { slug: string; situacao: "falta" | "sobra" }[] {
  return [...cadastro].flatMap(([slug, produto]) => {
    const deveria = produto.categoria === categoria;
    if (deveria === naLoja.has(slug)) return [];
    return { slug, situacao: deveria ? "falta" : "sobra" };
  });
}

/** O que um programa escreve quando faltou um dado. */
const ESTRANHO = /\bNaN\b|\bundefined\b|\bnull\b|\[object Object\]/;

/** A primeira linha com um texto que não era para o cliente ver. */
export const acharTextoEstranho = (texto: string): string | null =>
  texto
    .split("\n")
    .map((linha) => linha.trim())
    .find((linha) => ESTRANHO.test(linha)) ?? null;

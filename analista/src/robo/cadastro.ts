// O que a loja deveria mostrar. O robô compara isto com o que o cliente vê, e
// assim acha diferenças em que ninguém pensou antes.

export interface ProdutoDoCadastro {
  nome: string;
  descricao: string;
  /** Como em "P: busto 88 cm | M: ...", ou `null` se não há tabela. */
  medidas: string | null;
  precoCentavos: number;
  /** O slug da categoria. */
  categoria: string;
  nomeDaCategoria: string;
  freteCentavos: number;
  prazoDias: number;
  /** O endereço da foto principal. */
  foto: string | null;
  /** Todas, na ordem, com a principal primeiro. */
  fotos: readonly string[];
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
  const aMais = [...tamanhos.keys()].find((t) => !estoque.has(t));
  if (aMais)
    return `A página vende o tamanho ${aMais}, que não existe no cadastro`;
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

/** Junta espaços e quebras de linha, que mudam sem mudar o texto. */
export const juntarEspacos = (texto: string) =>
  texto.replace(/\s+/g, " ").trim();

const NUMERO_DE_MEDIDA = /\d+(?:,\d+)?(?=\s*cm)/g;

/** Compara a tabela de medidas pelos números, na ordem em que aparecem. */
export function compararMedidas(
  cadastro: string | null,
  naLoja: string | null,
): string | null {
  if (cadastro === null) {
    return naLoja === null
      ? null
      : "A página tem uma tabela de medidas que não está no cadastro";
  }
  if (naLoja === null) return "A tabela de medidas não aparece na página";
  const ler = (texto: string) => (texto.match(NUMERO_DE_MEDIDA) ?? []).join();
  if (ler(cadastro) !== ler(naLoja))
    return "A tabela de medidas não é a do cadastro";
  // "P: busto 88 cm | M: ..." começa cada parte com o tamanho.
  const palavras = new Set(naLoja.split(/\s+/));
  const falta = cadastro
    .split("|")
    .map((parte) => parte.split(":")[0]!.trim())
    .find((tamanho) => !palavras.has(tamanho));
  return falta ? `A tabela de medidas não mostra o tamanho ${falta}` : null;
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
const ESTRANHO =
  /\bNaN\b|\bundefined\b|\bnull\b|\[object Object\]|\bInfinity\b|Invalid Date|\{\{|\$\{|&[a-z]+;|\uFFFD|Ã[£§¡©³ª]|lorem ipsum/i;

/** A primeira linha com um texto que não era para o cliente ver. */
export const acharTextoEstranho = (texto: string): string | null =>
  texto
    .split("\n")
    .map((linha) => linha.trim())
    .find((linha) => ESTRANHO.test(linha)) ?? null;

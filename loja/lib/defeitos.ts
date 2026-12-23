// Os defeitos que podem ser ligados de propósito, para o robô ter o que achar.
// A linha DEFEITOS do .env diz quais estão ligados: nomes separados por vírgula,
// ou "todos". Vazia, a loja funciona normalmente.

/** Cada defeito e o produto em que ele aparece, quando é de um produto só. */
export const DEFEITOS = {
  "tamanho-nao-seleciona": "vestido-longo-verde",
  "frete-com-erro": "mochila-urbana",
  "botao-escondido-no-celular": "camiseta-listrada",
  "foto-quebrada": "tenis-de-lona",
  "link-quebrado": null,
  "busca-incompleta": "bolsa-transversal-preta",
  "pagina-lenta": "tenis-branco-casual",
  "erro-de-codigo": "camiseta-branca-lisa",
} as const;

export type Defeito = keyof typeof DEFEITOS;

const TAMANHO_COM_DEFEITO = "M";
const DEMORA_EM_MILISSEGUNDOS = 5000;

export function lerDefeitos(texto: string | undefined): Set<Defeito> {
  const conhecidos = Object.keys(DEFEITOS) as Defeito[];
  const pedidos = (texto ?? "")
    .split(",")
    .map((nome) => nome.trim())
    .filter(Boolean);
  if (pedidos.length === 1 && pedidos[0] === "todos") {
    return new Set(conhecidos);
  }

  // Um nome errado passaria despercebido, e o teste acharia que ligou algo.
  const errado = pedidos.find((nome) => !conhecidos.includes(nome as Defeito));
  if (errado) {
    throw new Error(
      `Defeito desconhecido em DEFEITOS: "${errado}". Use: todos, ${conhecidos.join(", ")}.`,
    );
  }
  return new Set(pedidos as Defeito[]);
}

const estaLigado = (defeito: Defeito) =>
  lerDefeitos(process.env.DEFEITOS).has(defeito);

/** Diz se o defeito está ligado e se é neste produto que ele aparece. */
export const temDefeito = (defeito: Defeito, slug: string) =>
  DEFEITOS[defeito] === slug && estaLigado(defeito);

export const tamanhoTravado = (slug: string, tamanho: string) =>
  tamanho === TAMANHO_COM_DEFEITO && temDefeito("tamanho-nao-seleciona", slug);

/** O endereço da foto principal, que aponta para o nada quando há defeito. */
export const fotoPrincipal = (slug: string, endereco: string) =>
  temDefeito("foto-quebrada", slug)
    ? endereco.replace(".webp", "-antiga.webp")
    : endereco;

export const enderecoDasTrocas = () =>
  estaLigado("link-quebrado") ? "/trocas-e-devolucoes" : "/trocas";

export async function demorarSeLento(slug: string) {
  if (!temDefeito("pagina-lenta", slug)) return;
  await new Promise((pronto) => setTimeout(pronto, DEMORA_EM_MILISSEGUNDOS));
}

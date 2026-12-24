// Os defeitos que podem ser ligados de propósito, para o robô ter o que achar.
// A linha DEFEITOS do .env diz quais estão ligados: nomes separados por vírgula,
// "todos" para os da demonstração ou "sutis". Vazia, a loja funciona normalmente.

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

/**
 * Com estes, a loja funciona do começo ao fim, mas entrega a coisa errada. Eles
 * ficam fora do "todos" para a demonstração continuar simples de entender.
 */
export const DEFEITOS_SUTIS = {
  "botao-coberto": "tenis-cano-alto",
  "preco-diferente-no-carrinho": "vestido-preto-basico",
  "tamanho-trocado": "camiseta-preta-lisa",
  "total-sem-frete": null,
  "quantidade-parada": null,
  "busca-exige-acento": null,
  "ordem-invertida": null,
} as const;

const TODOS = { ...DEFEITOS, ...DEFEITOS_SUTIS };

export type Defeito = keyof typeof TODOS;

const TAMANHO_COM_DEFEITO = "M";
const DEMORA_EM_MILISSEGUNDOS = 5000;
const DIFERENCA_NO_CARRINHO = 1000;

export function lerDefeitos(texto: string | undefined): Set<Defeito> {
  const conhecidos = Object.keys(TODOS) as Defeito[];
  const pedidos = (texto ?? "")
    .split(",")
    .map((nome) => nome.trim())
    .filter(Boolean);
  if (pedidos.length === 1 && pedidos[0] === "todos") {
    return new Set(Object.keys(DEFEITOS) as Defeito[]);
  }
  if (pedidos.length === 1 && pedidos[0] === "sutis") {
    return new Set(Object.keys(DEFEITOS_SUTIS) as Defeito[]);
  }

  // Um nome errado passaria despercebido, e o teste acharia que ligou algo.
  const errado = pedidos.find((nome) => !conhecidos.includes(nome as Defeito));
  if (errado) {
    throw new Error(
      `Defeito desconhecido em DEFEITOS: "${errado}". Use: todos, sutis, ${conhecidos.join(", ")}.`,
    );
  }
  return new Set(pedidos as Defeito[]);
}

export const estaLigado = (defeito: Defeito) =>
  lerDefeitos(process.env.DEFEITOS).has(defeito);

/** Diz se o defeito está ligado e se é neste produto que ele aparece. */
export const temDefeito = (defeito: Defeito, slug: string) =>
  TODOS[defeito] === slug && estaLigado(defeito);

export const precoNoCarrinho = (slug: string, precoCentavos: number) =>
  temDefeito("preco-diferente-no-carrinho", slug)
    ? precoCentavos + DIFERENCA_NO_CARRINHO
    : precoCentavos;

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

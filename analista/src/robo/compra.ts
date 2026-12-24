// As contas que o robô refaz durante a compra. A loja pode funcionar do começo
// ao fim e, mesmo assim, cobrar o valor errado.
import { emReais } from "../formatos.ts";

const VALOR = /R\$\s*([\d.]+,\d{2})/;

/** O primeiro valor em reais do texto, em centavos: "R$ 1.129,00" é 112900. */
export function lerReais(texto: string): number | null {
  const valor = VALOR.exec(texto)?.[1];
  return valor ? Number(valor.replace(/\D/g, "")) : null;
}

/** Todos os valores em reais do texto, na ordem. */
export const lerTodosOsReais = (texto: string): number[] =>
  [...texto.matchAll(new RegExp(VALOR, "g"))].map(([valor]) =>
    Number(valor.replace(/\D/g, "")),
  );

/** O valor que vem logo depois de um nome, como em "Total com frete R$ 95,00". */
export function lerValorDe(texto: string, nome: RegExp): number | null {
  const achado = nome.exec(texto);
  if (!achado) return null;
  // Se o valor não vem logo em seguida, como em "R$ NaN", ele não existe.
  const resto = texto.slice(achado.index + achado[0].length).trimStart();
  return VALOR.exec(resto)?.index === 0 ? lerReais(resto) : null;
}

export interface ContaDaCompra {
  produtos: { precoCentavos: number | null; quantidade: number }[];
  freteCentavos: number | null;
  /** O total que a loja mostra. */
  totalCentavos: number | null;
}

/** Diz o que há de errado no total, ou `null` se a conta fecha. */
export function conferirTotal(
  c: ContaDaCompra,
): { esperado: string; aconteceu: string } | null {
  const { freteCentavos, totalCentavos } = c;
  const produtos = c.produtos.flatMap(({ precoCentavos, quantidade }) =>
    precoCentavos === null ? [] : { precoCentavos, quantidade },
  );
  // Sem todos os números, o robô não acusa ninguém.
  if (
    produtos.length < c.produtos.length ||
    freteCentavos === null ||
    totalCentavos === null
  ) {
    return null;
  }
  const certo = produtos.reduce(
    (soma, p) => soma + p.precoCentavos * p.quantidade,
    freteCentavos,
  );
  if (totalCentavos === certo) return null;
  return {
    esperado: `${produtos.map((p) => `${p.quantidade} × ${emReais(p.precoCentavos)}`).join(" + ")} + ${emReais(freteCentavos)} de frete = ${emReais(certo)}`,
    aconteceu: `O total mostrado é ${emReais(totalCentavos)}`,
  };
}

/** Tira os acentos e mantém o resto: "Tênis" vira "Tenis". */
export const semAcentos = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "");

/** O primeiro par fora de ordem, ou `null` se a lista está certa. */
export function acharForaDeOrdem(
  precos: number[],
  ordem: "menor" | "maior",
): [number, number] | null {
  for (const [i, preco] of precos.entries()) {
    const seguinte = precos[i + 1];
    if (seguinte === undefined) break;
    if (ordem === "menor" ? seguinte < preco : seguinte > preco)
      return [preco, seguinte];
  }
  return null;
}

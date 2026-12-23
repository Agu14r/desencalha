/** Um pedaço de HTML pronto. Só a função `html` cria um. */
export class Html {
  readonly texto: string;
  constructor(texto: string) {
    this.texto = texto;
  }
}

type Valor = Html | string | number | false | null | undefined | Valor[];

const TROCAS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escrever(valor: Valor): string {
  if (valor === false || valor === null || valor === undefined) return "";
  if (Array.isArray(valor)) return valor.map(escrever).join("");
  if (valor instanceof Html) return valor.texto;
  return String(valor).replace(/[&<>"']/g, (letra) => TROCAS[letra] ?? letra);
}

/**
 * Monta HTML a partir de um texto. Tudo que entra por `${}` é tratado como texto
 * comum, então o nome de um produto nunca vira código na página.
 */
export const html = (partes: TemplateStringsArray, ...valores: Valor[]) =>
  new Html(
    partes.reduce(
      (texto, parte, i) => texto + escrever(valores[i - 1]) + parte,
    ),
  );

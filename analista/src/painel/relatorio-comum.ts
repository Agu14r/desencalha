// O que os relatórios de cada setor têm em comum.
import { html } from "./html.ts";

export const quandoFoi = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeStyle: "short",
});

const RELATORIOS = [
  ["relatorio", "Desenvolvimento"],
  ["relatorio-de-produtos", "Produtos"],
  ["relatorio-de-gestao", "Gestão"],
] as const;

/** Os links que trocam de relatório, com o aberto marcado. */
export const escolherRelatorio = (aberto: (typeof RELATORIOS)[number][0]) =>
  html`<nav class="opcoes" aria-label="Escolher o relatório">
    ${RELATORIOS.map(([id, nome]) =>
      id === aberto
        ? html`<a href="#${id}" aria-current="page">${nome}</a>`
        : html`<a href="#${id}">${nome}</a>`,
    )}
  </nav>`;

/** Uma linha de ficha, com o nome à esquerda. */
export const linha = (nome: string, valor: string | number) =>
  html`<div>
    <dt>${nome}</dt>
    <dd>${valor}</dd>
  </div>`;

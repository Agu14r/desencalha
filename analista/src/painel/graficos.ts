// O que a área de números e o relatório de gestão mostram do mesmo jeito.
import { contar, emPorcentagem } from "../formatos.ts";
import { concluirSemanas } from "./conclusoes.ts";
import type { Painel } from "./dados.ts";
import { html } from "./html.ts";

/** "15,7% a menos que nos 30 dias anteriores". */
export function mudanca(agora: number, antes: number) {
  const mudou = antes > 0 ? agora / antes - 1 : 0;
  return Math.abs(mudou) < 0.005
    ? "igual aos 30 dias anteriores"
    : `${emPorcentagem(Math.abs(mudou))} ${mudou > 0 ? "a mais" : "a menos"} que nos 30 dias anteriores`;
}

const diaCurto = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

/** As vendas de cada semana. O `id` liga o título ao bloco. */
export function semanas({ vendasPorSemana }: Painel, id: string) {
  const { frase, media } = concluirSemanas(vendasPorSemana);
  const maior = Math.max(1, ...vendasPorSemana.map((s) => s.vendas));
  return html`<section aria-labelledby="${id}">
    <h2 id="${id}">${frase}</h2>
    <div class="grafico">
      <ol class="semanas">
        ${vendasPorSemana.map(
          ({ inicio, vendas }) =>
            html`<li>
              <b>${vendas}</b
              ><i style="--parte:${(vendas / maior).toFixed(3)}"></i
              ><span>${diaCurto.format(new Date(inicio))}</span>
            </li>`,
        )}
      </ol>
      ${
        media !== null &&
        html`<div
          class="media"
          style="--parte:${Math.min(media / maior, 1).toFixed(3)}"
        ></div>`
      }
    </div>
    <p class="suave">
      Vendas em cada semana, com o dia em que ela começou.
      ${
        media !== null &&
        `A linha é a média das anteriores: ${contar(Math.round(media), "venda", "vendas")}.`
      }
    </p>
  </section>`;
}

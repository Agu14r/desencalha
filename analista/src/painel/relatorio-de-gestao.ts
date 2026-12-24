// O relatório de quem decide: uma folha com a situação da loja, o que vem primeiro
// e quem resolve. Os detalhes ficam nos outros dois relatórios.
import { contar, emPorcentagem, emReais, porExtenso } from "../formatos.ts";
import { concluirMes, oQueMudou } from "./conclusoes.ts";
import type { Painel } from "./dados.ts";
import { mudanca, semanas } from "./graficos.ts";
import { html } from "./html.ts";
import { escolherRelatorio, quandoFoi } from "./relatorio-comum.ts";
import { juntarProdutos, SETOR } from "./relatorio-de-produtos.ts";

/** Quantos problemas de cada tipo cabem na folha. */
const MAXIMO_POR_TIPO = 3;

export interface Prioridade {
  fazer: string;
  lugar: string;
  impacto: string;
  quem: string;
}

/** Os erros que estragam a compra e, depois, onde há mais dinheiro parado. */
export function escolherPrioridades(p: Painel): Prioridade[] {
  const vistas = new Set<string>();
  // Um produto com várias ações ocupa um lugar só, com a mais importante.
  const unicas = p.plano.filter(({ origem }) => {
    if (vistas.has(origem)) return false;
    vistas.add(origem);
    return true;
  });
  const primeiras = (quando: "agora" | "semana") =>
    unicas.filter((a) => a.quando === quando).slice(0, MAXIMO_POR_TIPO);
  return [
    ...primeiras("agora").map((a) => ({
      fazer: a.fazer,
      lugar: a.lugar,
      impacto: "Estraga a compra",
      quem: "Desenvolvimento",
    })),
    ...primeiras("semana").map((a) => {
      const produto = p.produtos.find((x) => a.origem === `#${x.slug}`);
      return {
        fazer: a.fazer,
        lugar: a.lugar,
        impacto: `${emReais(produto?.valorEmEstoqueCentavos ?? 0)} parados`,
        quem: SETOR[a.setor ?? "comercial"],
      };
    }),
  ];
}

/** Uma ou duas vendas a menos são o sobe e desce normal de um produto. */
const QUEDA_QUE_IMPORTA = 3;

/** Os produtos que mais perderam vendas, do que mais caiu para o que menos caiu. */
export const acharQuedas = ({ produtos }: Painel) =>
  produtos
    .flatMap(({ nome, vendas, antes, situacao }) =>
      antes && antes.vendas - vendas >= QUEDA_QUE_IMPORTA
        ? [
            {
              nome,
              antes: antes.vendas,
              agora: vendas,
              esgotado: situacao === "esgotado",
            },
          ]
        : [],
    )
    .sort((a, b) => b.antes - b.agora - (a.antes - a.agora))
    .slice(0, 3);

const dizerQuedas = (quedas: ReturnType<typeof acharQuedas>) =>
  quedas
    .map(
      ({ nome, antes, agora, esgotado }) =>
        `${nome}, de ${antes} para ${agora}${esgotado ? ", porque está esgotado" : ""}`,
    )
    .join("; ");

export function concluirGestao(p: Painel): string {
  const problemas = [
    p.graves > 0 &&
      `${contar(p.graves, "erro estraga", "erros estragam")} a compra`,
    p.graves === 0 &&
      p.parados > 0 &&
      `${emReais(p.valorParadoCentavos)} estão parados no estoque`,
  ].filter((frase) => frase !== false);
  const mes =
    p.periodo.anterior.vendas > 0
      ? concluirMes(p.periodo)
      : `A loja fez ${contar(p.periodo.atual.vendas, "venda", "vendas")} em 30 dias`;
  return [mes, problemas[0] ?? "nada estraga a compra"].join(", e ");
}

const COMO_ESTIMA =
  "O faturamento é uma estimativa: unidades vendidas vezes o preço atual de cada produto, sem frete nem descontos.";

/** Os números que resumem a loja, cada um com o que o explica. */
function resumir(p: Painel): [valor: string, nome: string, detalhe: string][] {
  const { atual, anterior } = p.periodo;
  const emEstoque = p.produtos.reduce(
    (soma, x) => soma + x.valorEmEstoqueCentavos,
    0,
  );
  const conversao = ({ vendas, visitas }: typeof atual) =>
    visitas === 0 ? 0 : vendas / visitas;
  const faturamento = p.faturamentoCentavos;
  return [
    [
      emReais(faturamento.atual),
      "de faturamento estimado",
      mudanca(faturamento.atual, faturamento.anterior),
    ],
    [
      atual.vendas.toLocaleString("pt-BR"),
      "vendas em 30 dias",
      mudanca(atual.vendas, anterior.vendas),
    ],
    [
      emPorcentagem(conversao(atual)),
      "das visitas viram venda",
      anterior.visitas > 0
        ? `eram ${emPorcentagem(conversao(anterior))} nos 30 dias anteriores`
        : "",
    ],
    [
      emReais(p.valorParadoCentavos),
      "parados no estoque",
      p.parados === 0
        ? "nenhum produto parado"
        : `${emPorcentagem(p.valorParadoCentavos / emEstoque)} do estoque, em ${contar(p.parados, "produto", "produtos")}`,
    ],
    [
      String(p.graves),
      p.graves === 1 ? "erro estraga a compra" : "erros estragam a compra",
      `de ${contar(p.erros, "erro encontrado", "erros encontrados")}`,
    ],
  ];
}

/** O tamanho do trabalho de cada setor, com o relatório que tem os detalhes. */
function dividirTrabalho(p: Painel) {
  const produtos = juntarProdutos(p);
  const doSetor = (setor: keyof typeof SETOR) =>
    produtos.filter(({ acoes }) => acoes.some((a) => a.setor === setor)).length;
  const melhorar = (n: number) =>
    `${contar(n, "produto", "produtos")} para melhorar`;
  return [
    {
      setor: "Desenvolvimento",
      relatorio: "#relatorio",
      quantos: p.erros,
      trabalho: `${contar(p.erros, "erro", "erros")} para consertar`,
    },
    ...(["comercial", "conteudo"] as const).map((setor) => ({
      setor: SETOR[setor],
      relatorio: "#relatorio-de-produtos",
      quantos: doSetor(setor),
      trabalho: melhorar(doSetor(setor)),
    })),
  ].filter(({ quantos }) => quantos > 0);
}

const contarMudancas = (p: Painel): string | null => {
  const ultima = p.historico.at(-1);
  if (!ultima) return null;
  const mudancas = oQueMudou(ultima, p).map(({ texto }) => texto);
  return mudancas.length === 0
    ? "Os erros e o dinheiro parado são os mesmos da análise anterior."
    : `Desde a análise anterior: ${mudancas.join(", ")}.`;
};

export function escreverGestao(p: Painel): string {
  const prioridades = escolherPrioridades(p);
  const quedas = acharQuedas(p);
  return [
    `Situação da loja, ${quandoFoi.format(new Date(p.feitaEm))}`,
    `${concluirGestao(p)}.`,
    "",
    ...resumir(p).map(([valor, nome, detalhe]) =>
      [`${valor} ${nome}`, detalhe].filter(Boolean).join(", "),
    ),
    COMO_ESTIMA,
    ...(quedas.length > 0
      ? [`Quem mais perdeu vendas: ${dizerQuedas(quedas)}`]
      : []),
    ...(prioridades.length > 0
      ? [
          "",
          "O que vem primeiro:",
          ...prioridades.map(
            (x, i) =>
              `${i + 1}. ${x.fazer}: ${x.lugar} (${x.impacto}). Quem resolve: ${x.quem}`,
          ),
        ]
      : []),
  ].join("\n");
}

export function relatorioDeGestao(p: Painel) {
  const prioridades = escolherPrioridades(p);
  const trabalho = dividirTrabalho(p);
  const quedas = acharQuedas(p);
  const mudancas = contarMudancas(p);
  const ultimoDia = new Date(p.hoje);
  ultimoDia.setUTCDate(ultimoDia.getUTCDate() - 1);
  return html`<section
    class="area largura encaminhavel"
    id="relatorio-de-gestao"
    data-aba="relatorio"
    data-titulo="Navigg, relatório de gestão"
  >
    <header class="abertura">
      ${escolherRelatorio("relatorio-de-gestao")}
      <h1>${concluirGestao(p)}</h1>
      <p class="suave">
        Números de 30 dias, até ${porExtenso(ultimoDia)}. Loja testada em
        ${quandoFoi.format(new Date(p.feitaEm))}.
      </p>
      <div class="botoes">
        <button class="botao cheio" type="button" data-imprimir hidden>
          Salvar em PDF
        </button>
        <button
          class="botao"
          type="button"
          data-copiar="${escreverGestao(p)}"
          hidden
        >
          Copiar o resumo
        </button>
      </div>
    </header>
    <section aria-label="Números principais">
      <ul class="principais">
        ${resumir(p).map(
          ([valor, nome, detalhe]) =>
            html`<li>
              <b>${valor}</b> ${nome}
              ${detalhe && html`<small>${detalhe}</small>`}
            </li>`,
        )}
      </ul>
      <p class="suave">${COMO_ESTIMA}</p>
    </section>
    ${
      prioridades.length > 0 &&
      html`<section aria-labelledby="prioridades">
        <h2 id="prioridades">O que vem primeiro</h2>
        <ol class="prioridades">
          ${prioridades.map(
            (x, i) =>
              html`<li>
                <b>${i + 1}</b>
                <div>
                  <b>${x.fazer}</b>
                  <p>${x.lugar}. ${x.impacto}.</p>
                </div>
                <span>${x.quem}</span>
              </li>`,
          )}
        </ol>
      </section>`
    }
    <div class="duas">
      <div>${semanas(p, "semanas-da-gestao")}</div>
      <section aria-labelledby="quem-age">
        <h2 id="quem-age">Quem precisa agir</h2>
        ${
          trabalho.length === 0
            ? html`<p>Nenhum setor tem trabalho pendente.</p>`
            : html`<ul class="quem-age">
                ${trabalho.map(
                  (x) =>
                    html`<li>
                      <a href="${x.relatorio}">${x.setor}</a>: ${x.trabalho}
                    </li>`,
                )}
              </ul>`
        }
        ${
          quedas.length > 0 &&
          html`<p>Quem mais perdeu vendas no mês: ${dizerQuedas(quedas)}.</p>`
        }
        ${mudancas && html`<p class="suave">${mudancas}</p>`}
      </section>
    </div>
  </section>`;
}

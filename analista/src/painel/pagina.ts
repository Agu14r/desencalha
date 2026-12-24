import { readFileSync } from "node:fs";
import { contar, emPorcentagem, emReais, porExtenso } from "../formatos.ts";
import {
  concluirSemanas,
  contarOCaminho,
  emCadaCem,
  oQueMudou,
} from "./conclusoes.ts";
import type { AcaoDoPainel, Painel, TotaisDoPeriodo } from "./dados.ts";
import { Html, html } from "./html.ts";
import { relatorio } from "./relatorio.ts";
import { relatorioDeProdutos } from "./relatorio-de-produtos.ts";
import { NOME, ROBO } from "./robo.ts";
import { SITUACAO, vitrine } from "./vitrine.ts";

const ler = (nome: string) =>
  new Html(readFileSync(new URL(`navegador/${nome}`, import.meta.url), "utf8"));

const QUANDO = {
  agora: [
    "Agora",
    "Enquanto isso não for resolvido, há clientes que não conseguem comprar.",
  ],
  semana: [
    "Esta semana",
    "Para os produtos parados, do maior para o menor valor.",
  ],
  depois: ["Quando der", "A compra funciona, mas a loja fica melhor sem isto."],
} as const;

const quandoFoi = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** O painel inteiro em uma página, que abre em qualquer navegador. */
export function escreverPagina(p: Painel): string {
  return html`<!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link
          rel="icon"
          href="data:image/svg+xml,${encodeURIComponent(ROBO.texto.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'))}"
        />
        <title>Painel da loja | Navigg</title>
        <style>
          ${ler("pagina.css")}
        </style>
      </head>
      <body>
        <header class="topo">
          <div class="largura">
            <a class="marca" href="#vitrine">${NOME}</a>
            <nav aria-label="Áreas do painel">
              <a href="#vitrine">Vitrine</a>
              <a href="#plano">Plano</a>
              <a href="#numeros">Números</a>
              <a href="#relatorio">Relatórios</a>
              <a href="${p.loja}">Voltar para a loja</a>
            </nav>
          </div>
        </header>
        <main>
          ${vitrine(p)} ${plano(p)} ${numeros(p)} ${relatorio(p)}
          ${relatorioDeProdutos(p)}
        </main>
        <footer class="largura">
          <p>
            O robô testou ${contar(p.paginasTestadas, "página", "páginas")} em
            ${quandoFoi.format(new Date(p.feitaEm))}, no computador e no
            celular. As causas são as mais prováveis pelos números, não
            certezas. O sistema sugere, e quem decide é você.
          </p>
          <p>
            Loja falsa, com números inventados.
            <a href="https://github.com/Agu14r/navigg">Conheça o projeto</a>
          </p>
        </footer>
        <script>
          ${ler("pagina.js")};
        </script>
      </body>
    </html> `.texto;
}

function numeros(p: Painel) {
  return html`<section class="area largura" id="numeros">
    <header class="abertura">
      <h1>Como a loja está vendendo</h1>
      <p class="suave">Os números são dos últimos 30 dias, na loja toda.</p>
    </header>
    <div class="duas">
      ${caminho(p.periodo.atual, p.periodo.anterior)} ${semanas(p)}
    </div>
    ${desdeAUltima(p)} ${todosOsProdutos(p)}
  </section>`;
}

function mudanca(agora: number, antes: number) {
  const mudou = antes > 0 ? agora / antes - 1 : 0;
  return Math.abs(mudou) < 0.005
    ? "igual aos 30 dias anteriores"
    : `${emPorcentagem(Math.abs(mudou))} ${mudou > 0 ? "a mais" : "a menos"} que nos 30 dias anteriores`;
}

function caminho(atual: TotaisDoPeriodo, anterior: TotaisDoPeriodo) {
  const { carrinhos, vendas } = emCadaCem(atual);
  const linhas = [
    ["visita", "visitas", atual.visitas, anterior.visitas],
    ["carrinho", "foram para o carrinho", atual.carrinhos, anterior.carrinhos],
    ["venda", "vendas", atual.vendas, anterior.vendas],
  ] as const;
  return html`<section aria-labelledby="caminho">
    <h2 id="caminho">${contarOCaminho(atual)}</h2>
    ${
      atual.visitas > 0 &&
      html`<div class="cem" aria-hidden="true">
        ${Array.from(
          { length: 100 },
          (_, i) =>
            html`<i
              class="${i < vendas ? "venda" : i < carrinhos ? "carrinho" : ""}"
            ></i>`,
        )}
      </div>`
    }
    <ul class="totais">
      ${linhas.map(
        ([classe, nome, agora, antes]) =>
          html`<li>
            <i class="${classe}"></i>
            <span
              ><b>${agora.toLocaleString("pt-BR")}</b> ${nome}
              <small>${mudanca(agora, antes)}</small></span
            >
          </li>`,
      )}
    </ul>
  </section>`;
}

const diaCurto = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

function semanas({ vendasPorSemana }: Painel) {
  const { frase, media } = concluirSemanas(vendasPorSemana);
  const maior = Math.max(1, ...vendasPorSemana.map((s) => s.vendas));
  return html`<section aria-labelledby="semanas">
    <h2 id="semanas">${frase}</h2>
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

function desdeAUltima(p: Painel) {
  const ultima = p.historico.at(-1);
  if (!ultima) {
    return html`<section>
      <h2>Esta é a primeira análise</h2>
      <p class="suave">A partir da próxima, dá para ver aqui o que melhorou.</p>
    </section>`;
  }
  const mudancas = oQueMudou(ultima, p);
  return html`<section aria-labelledby="desde">
    <h2 id="desde">
      ${
        mudancas.length === 0
          ? "Nada mudou desde a última análise"
          : "O que mudou desde a última análise"
      }
    </h2>
    ${
      mudancas.length === 0
        ? html`<p class="suave">
            Em ${quandoFoi.format(new Date(ultima.feitaEm))}, a loja tinha os
            mesmos ${contar(p.erros, "erro", "erros")} e
            ${emReais(p.valorParadoCentavos)} parados.
          </p>`
        : html`<ul class="mudancas">
            ${mudancas.map(
              ({ texto, melhorou }) =>
                html`<li>
                  <span class="selo ${melhorou ? "bom" : "grave"}"
                    >${melhorou ? "Melhorou" : "Piorou"}</span
                  >
                  ${texto}
                </li>`,
            )}
          </ul>`
    }
    ${
      p.resolvidos.length > 0 &&
      html`<h3>Erros resolvidos</h3>
        <ul class="simples">
          ${p.resolvidos.map((texto) => html`<li>${texto}</li>`)}
        </ul>`
    }
    <details>
      <summary>Ver todas as análises</summary>
      ${historico(p)}
    </details>
  </section>`;
}

function historico(p: Painel) {
  const linhas = [...p.historico, p].slice(-6).toReversed();
  return html`<div class="rolar">
    <table>
      <thead>
        <tr>
          <th scope="col">Quando</th>
          <th scope="col">Dinheiro parado</th>
          <th scope="col">Erros</th>
          <th scope="col">Impedem a compra</th>
        </tr>
      </thead>
      <tbody>
        ${linhas.map(
          (a, i) =>
            html`<tr>
              <th scope="row">
                ${quandoFoi.format(new Date(a.feitaEm))}${i === 0 && " (esta)"}
              </th>
              <td>${emReais(a.valorParadoCentavos)}</td>
              <td>${a.erros}</td>
              <td>${a.graves}</td>
            </tr>`,
        )}
      </tbody>
    </table>
  </div>`;
}

function todosOsProdutos(p: Painel) {
  return html`<section aria-labelledby="todos">
    <h2 id="todos">Todos os produtos</h2>
    <div
      class="rolar"
      tabindex="0"
      role="region"
      aria-label="Tabela de produtos"
    >
      <table class="todos">
        <thead>
          <tr>
            ${[
              "Produto",
              "Situação",
              "Visitas",
              "Vão para o carrinho",
              "Vendas",
              "Dias sem vender",
              "Dinheiro no estoque",
            ].map((nome) => html`<th scope="col">${nome}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${p.produtos.map(
            (x) =>
              html`<tr>
                <th scope="row"><a href="#${x.slug}">${x.nome}</a></th>
                <td>
                  <span class="situacao ${x.situacao}"
                    >${SITUACAO[x.situacao]}</span
                  >
                </td>
                <td data-valor="${x.visitas}">${x.visitas}</td>
                <td data-valor="${x.taxaDeCarrinho}">
                  ${emPorcentagem(x.taxaDeCarrinho)}
                </td>
                <td data-valor="${x.vendas}">${x.vendas}</td>
                <td data-valor="${x.diasSemVender}">${x.diasSemVender}</td>
                <td data-valor="${x.valorEmEstoqueCentavos}">
                  ${emReais(x.valorEmEstoqueCentavos)}
                </td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>
    <p class="suave">
      “De olho” é o produto que ainda não vendeu, mas chegou ou voltou ao
      estoque há pouco tempo.
    </p>
  </section>`;
}

function plano(p: Painel) {
  return html`<section class="area largura" id="plano">
    <header class="abertura">
      <h1>
        ${
          p.plano.length === 0
            ? "Nada a fazer por aqui"
            : `${contar(p.plano.length, "passo", "passos")} para a loja vender mais`
        }
      </h1>
      <p class="suave">
        Marque o que já fez. Depois de um conserto, teste a loja de novo para
        confirmar.
      </p>
      <progress
        max="${p.plano.length}"
        value="0"
        aria-label="Passos feitos"
        hidden
      ></progress>
    </header>
    ${(["agora", "semana", "depois"] as const).map((quando) => {
      const acoes = p.plano.filter((a) => a.quando === quando);
      return (
        acoes.length > 0 &&
        html`<section class="etapa">
          <h2>${QUANDO[quando][0]}</h2>
          <p class="suave">${QUANDO[quando][1]}</p>
          <ul>
            ${acoes.map((a) => passo(a, p))}
          </ul>
        </section>`
      );
    })}
  </section>`;
}

function passo(a: AcaoDoPainel, p: Painel) {
  const erro = p.listaDeErros.find((e) => a.origem === `#erro-${e.id}`);
  const produto = p.produtos.find((x) => a.origem === `#${x.slug}`);
  const imagem = erro ? erro.foto : produto?.foto && p.loja + produto.foto;
  return html`<li>
    <input
      type="checkbox"
      id="passo-${a.prioridade}"
      data-passo="${a.prioridade}"
      data-chave="${a.lugar}: ${a.fazer}"
    />
    <span class="retrato ${erro ? "erro" : ""}"
      >${imagem && html`<img src="${imagem}" alt="" loading="lazy" />`}</span
    >
    <div>
      <label for="passo-${a.prioridade}">${a.fazer}</label>
      <p><a href="${a.origem}">${a.lugar}</a>. ${a.porque}</p>
      ${
        a.conferirEm &&
        html`<p class="suave">
          Confira o resultado em ${porExtenso(new Date(a.conferirEm))}.
        </p>`
      }
    </div>
  </li>`;
}

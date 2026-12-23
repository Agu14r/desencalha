import { readFileSync } from "node:fs";
import { contar, emPorcentagem, emReais, porExtenso } from "../formatos.ts";
import type {
  AcaoDoPainel,
  Comparacao,
  ErroDoPainel,
  Painel,
  ProdutoDoPainel,
  TotaisDoPeriodo,
} from "./dados.ts";
import { Html, html } from "./html.ts";
import { mapaDaMare } from "./mare.ts";
import { ROBO } from "./robo.ts";

const ler = (nome: string) =>
  new Html(readFileSync(new URL(`navegador/${nome}`, import.meta.url), "utf8"));

const GRAVIDADE = {
  grave: "Impede a compra",
  medio: "Atrapalha a compra",
  leve: "Não atrapalha a compra",
};
const SITUACAO = {
  parado: "Parado",
  vendendo: "Vendendo",
  esgotado: "Esgotado",
  "de-olho": "De olho",
};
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
        <title>Painel da loja | Desencalha</title>
        <style>
          ${ler("pagina.css")}
        </style>
      </head>
      <body>
        <header class="topo">
          <a class="marca" href="#visao-geral">${ROBO}Desencalha</a>
          <nav aria-label="Áreas do painel">
            <a href="#visao-geral">Visão geral</a>
            <a href="#produtos">Produtos</a>
            <a href="#erros">Erros <span class="conta">${p.erros}</span></a>
            <a href="#plano">Plano de ação</a>
          </nav>
          <a class="voltar" href="${p.loja}">Voltar para a loja</a>
        </header>
        <main>${visaoGeral(p)} ${produtos(p)} ${erros(p)} ${plano(p)}</main>
        <footer>
          <p>
            As causas são as mais prováveis pelos números, não certezas. O
            sistema sugere, e quem decide é você.
          </p>
          <p>
            Loja falsa, com números inventados.
            <a href="https://github.com/Agu14r/desencalha">Conheça o projeto</a>
          </p>
        </footer>
        <script>
          ${ler("pagina.js")};
        </script>
      </body>
    </html> `.texto;
}

function visaoGeral(p: Painel) {
  return html`<section class="area" id="visao-geral">
    <div class="cena">
      <div class="manchete">
        <h1>
          ${
            p.parados === 0
              ? "Nenhum produto encalhado"
              : `${emReais(p.valorParadoCentavos)} encalhados em ${contar(p.parados, "produto", "produtos")}`
          }
        </h1>
        <p>
          Cada barco é um produto, e o tamanho mostra quanto dinheiro está no
          estoque. Toque em um para ver os detalhes.
        </p>
      </div>
      <div class="rolar" tabindex="0" aria-label="Mapa dos produtos">
        ${mapaDaMare(p.produtos)}
      </div>
    </div>

    <div class="faixa duas">
      <div>
        <h2>
          ${
            p.graves === 0
              ? "Nada impede a compra"
              : `${contar(p.graves, "erro impede", "erros impedem")} a compra`
          }
        </h2>
        <p class="suave">
          O robô testou ${contar(p.paginasTestadas, "página", "páginas")} em
          ${quandoFoi.format(new Date(p.feitaEm))}, no computador e no celular.
        </p>
        ${
          p.resolvidos.length > 0 &&
          html`<div class="resolvidos">
            <b
              >${contar(p.resolvidos.length, "erro resolvido", "erros resolvidos")}
              desde a última análise</b
            >
            <ul>
              ${p.resolvidos.map((texto) => html`<li>${texto}</li>`)}
            </ul>
          </div>`
        }
        <ul class="miniaturas">
          ${p.listaDeErros.slice(0, 3).map(
            (e) =>
              html`<li>
                <a href="#erro-${e.id}"
                  ><img src="${e.foto}" alt="" loading="lazy" /><b
                    >${e.titulo}</b
                  >${e.lugar}</a
                >
              </li>`,
          )}
        </ul>
        ${p.erros > 3 && html`<a class="seguir" href="#erros">Ver os ${p.erros} erros</a>`}
      </div>
      <div>
        <h2>Comece por aqui</h2>
        <ol class="primeiros">
          ${p.plano.slice(0, 4).map(
            (a) =>
              html`<li>
                <a href="${a.origem}">${a.fazer}</a>
                <span class="suave">${a.lugar}</span>
              </li>`,
          )}
        </ol>
        ${
          p.plano.length > 4 &&
          html`<a class="seguir" href="#plano">Ver o plano completo</a>`
        }
      </div>
    </div>

    <div class="faixa agua">
      <h2>De quem visita a quem compra, nos últimos 30 dias</h2>
      ${caminho(p.periodo.atual, p.periodo.anterior)}
    </div>

    <div class="faixa duas">
      <div>
        <h2>Vendas por semana</h2>
        ${semanas(p)}
      </div>
      <div>
        <h2>Análises anteriores</h2>
        ${historico(p)}
      </div>
    </div>
  </section>`;
}

function caminho(atual: TotaisDoPeriodo, anterior: TotaisDoPeriodo) {
  const passos = [
    ["Visitas", atual.visitas, anterior.visitas],
    ["Foram para o carrinho", atual.carrinhos, anterior.carrinhos],
    ["Vendas", atual.vendas, anterior.vendas],
  ] as const;
  return html`<ol class="caminho">
    ${passos.map(([nome, valor, antes], i) => {
      const passoAnterior = passos[i - 1]?.[1];
      const mudou = antes > 0 ? valor / antes - 1 : 0;
      return html`<li>
        ${
          passoAnterior !== undefined &&
          html`<span class="passagem"
            >${emPorcentagem(passoAnterior ? valor / passoAnterior : 0)}
            seguem</span
          >`
        }
        <strong>${valor.toLocaleString("pt-BR")}</strong>
        <span>${nome}</span>
        <small
          >${
            Math.abs(mudou) < 0.005
              ? "igual aos 30 dias anteriores"
              : `${emPorcentagem(Math.abs(mudou))} ${mudou > 0 ? "a mais" : "a menos"} que nos 30 dias anteriores`
          }</small
        >
      </li>`;
    })}
  </ol>`;
}

const diaCurto = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

function semanas({ vendasPorSemana }: Painel) {
  const maior = Math.max(1, ...vendasPorSemana.map((s) => s.vendas));
  return html`<ol class="semanas">
    ${vendasPorSemana.map(
      ({ inicio, vendas }) =>
        html`<li>
          <b>${vendas}</b><i style="--parte:${(vendas / maior).toFixed(3)}"></i
          ><span>${diaCurto.format(new Date(inicio))}</span>
        </li>`,
    )}
  </ol>`;
}

function historico(p: Painel) {
  if (p.historico.length === 0) {
    return html`<p class="suave">
      Esta é a primeira. A partir da próxima, dá para ver aqui o que melhorou.
    </p>`;
  }
  const linhas = [...p.historico, p].slice(-6).toReversed();
  return html`<table>
    <thead>
      <tr>
        <th scope="col">Quando</th>
        <th scope="col">Parado</th>
        <th scope="col">Erros</th>
        <th scope="col">Impedem</th>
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
  </table>`;
}

function produtos(p: Painel) {
  const parados = p.produtos
    .filter((x) => x.diagnostico)
    .toSorted((a, b) => b.valorEmEstoqueCentavos - a.valorEmEstoqueCentavos);
  return html`<section class="area" id="produtos">
    <div class="faixa areia">
      <h1>
        ${
          parados.length === 0
            ? "Todos os produtos com estoque estão andando"
            : "Por que estes produtos não vendem"
        }
      </h1>
      <p>
        Têm estoque e estão há 30 dias ou mais sem vender. A comparação é com
        produtos da mesma categoria e de preço próximo que vendem bem.
      </p>
    </div>
    <div class="faixa parados">${parados.map(parado)}</div>
    <div class="faixa">
      <h2>Todos os produtos</h2>
      <div class="filtros" hidden>
        ${(["todos", "parado", "vendendo", "esgotado", "de-olho"] as const).map(
          (s) => {
            const quantos =
              s === "todos"
                ? p.produtos.length
                : p.produtos.filter((x) => x.situacao === s).length;
            return (
              quantos > 0 &&
              html`<button
                type="button"
                data-filtro="${s}"
                aria-pressed="${s === "todos" ? "true" : "false"}"
              >
                ${s === "todos" ? "Todos" : SITUACAO[s]} ${quantos}
              </button>`
            );
          },
        )}
      </div>
      <div class="rolar" tabindex="0" aria-label="Tabela de produtos">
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
                html`<tr
                  data-situacao="${x.situacao}"
                  ${!x.diagnostico && new Html(`id="${encodeURIComponent(x.slug)}"`)}
                >
                  <th scope="row">
                    ${x.diagnostico ? html`<a href="#${x.slug}">${x.nome}</a>` : x.nome}
                  </th>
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
        Visitas, carrinho e vendas são dos últimos 30 dias. “De olho” é o
        produto que ainda não vendeu, mas chegou ou voltou ao estoque há pouco
        tempo.
      </p>
    </div>
  </section>`;
}

function parado(x: ProdutoDoPainel) {
  const d = x.diagnostico!;
  return html`<article id="${x.slug}">
    <div>
      <p class="quanto">
        ${emReais(x.valorEmEstoqueCentavos)}
        <span>há ${contar(x.diasSemVender, "dia", "dias")} sem vender</span>
      </p>
      <h2>${x.nome}</h2>
      <p class="causa">
        ${d.causa}${d.confianca && html`<small>confiança ${d.confianca}</small>`}
      </p>
      <p>${d.explicacao}</p>
      ${
        d.outrasPistas.length > 0 &&
        html`<p>
          Também pode pesar: ${d.outrasPistas.join(", ").toLowerCase()}.
        </p>`
      }
    </div>
    ${
      d.comparacao.length > 0 &&
      html`<div>
        <p class="legenda">
          <span><i></i>este produto</span>
          <span
            ><i class="deles"></i
            >${contar(d.parecidos, "parecido que vende", "parecidos que vendem")}</span
          >
        </p>
        <dl class="comparacao">${d.comparacao.map(linhaDaComparacao)}</dl>
      </div>`
    }
  </article>`;
}

function linhaDaComparacao(c: Comparacao) {
  const maior = Math.max(c.dele, c.deles) || 1;
  const parte = (n: number) => ((n / maior) * 100).toFixed(1);
  return html`<div class="${c.destaque && "problema"}">
    <dt>${c.nome}</dt>
    <dd>
      <span style="--parte:${parte(c.dele)}%"><b>${c.textoDele}</b></span>
      <span class="deles" style="--parte:${parte(c.deles)}%"
        ><b>${c.textoDeles}</b></span
      >
    </dd>
  </div>`;
}

function erros(p: Painel) {
  return html`<section class="area" id="erros">
    <div class="faixa vermelha">
      <h1>
        ${
          p.erros === 0
            ? "O robô não encontrou nenhum erro"
            : `O robô encontrou ${contar(p.erros, "erro", "erros")} na loja`
        }
      </h1>
      <p>
        Cada um foi testado 3 vezes antes de entrar aqui. O robô sabe que ele
        existe hoje, mas não desde quando.
      </p>
    </div>
    <div class="faixa">
      ${(["grave", "medio", "leve"] as const).map((g) => {
        const lista = p.listaDeErros.filter((e) => e.gravidade === g);
        return (
          lista.length > 0 &&
          html`<h2>${GRAVIDADE[g]}</h2>
            <div class="provas ${g}">
              ${lista.map((e) => prova(e, p.loja))}
            </div>`
        );
      })}
      ${
        p.inconclusos.length > 0 &&
        html`<h2>Testes que não terminaram</h2>
          <p>Nestes casos, o robô não sabe dizer se há erro.</p>
          <ul>
            ${p.inconclusos.map((t) => html`<li>${t}</li>`)}
          </ul>`
      }
    </div>
  </section>`;
}

function prova(e: ErroDoPainel, loja: string) {
  const celular = e.telas.length === 1 && e.telas[0] === "celular";
  return html`<article id="erro-${e.id}" class="${celular && "em-pe"}">
    ${
      e.video
        ? html`<div class="filme">
            <video
              controls
              muted
              preload="none"
              src="${e.video}"
              poster="${e.foto}"
              aria-label="Vídeo do erro: ${e.descricao}"
            ></video>
          </div>`
        : html`<a href="${e.foto}"
            ><img
              src="${e.foto}"
              alt="Foto do erro: ${e.descricao}"
              loading="lazy"
          /></a>`
    }
    <div>
      <h3>${e.titulo}</h3>
      <p><b>${e.lugar}.</b> ${e.descricao}.</p>
      ${e.instavel && html`<p><b>Erro instável:</b> às vezes acontece, às vezes não.</p>`}
      <p class="suave">
        ${
          e.telas.length > 1
            ? "Acontece no computador e no celular."
            : `Visto no ${e.telas[0]}.`
        }
      </p>
      <a class="seguir" href="${loja}${e.pagina}#desencalha-erro=${e.id}"
        >Ver na loja</a
      >
    </div>
  </article>`;
}

function plano(p: Painel) {
  return html`<section class="area" id="plano">
    <div class="faixa agua">
      <h1>
        ${
          p.plano.length === 0
            ? "Nada a fazer por aqui"
            : `${contar(p.plano.length, "passo", "passos")} para desencalhar`
        }
      </h1>
      <p>
        Marque o que já fez. Depois de um conserto, teste a loja de novo para
        confirmar.
      </p>
      <progress
        max="${p.plano.length}"
        value="0"
        aria-label="Passos feitos"
        hidden
      ></progress>
    </div>
    ${(["agora", "semana", "depois"] as const).map((quando) => {
      const acoes = p.plano.filter((a) => a.quando === quando);
      return (
        acoes.length > 0 &&
        html`<div class="faixa etapa ${quando}">
          <div>
            <h2>${QUANDO[quando][0]}</h2>
            <p>${QUANDO[quando][1]}</p>
          </div>
          <ul>
            ${acoes.map(passo)}
          </ul>
        </div>`
      );
    })}
  </section>`;
}

function passo(a: AcaoDoPainel) {
  return html`<li>
    <input
      type="checkbox"
      id="passo-${a.prioridade}"
      data-chave="${a.lugar}: ${a.fazer}"
    />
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

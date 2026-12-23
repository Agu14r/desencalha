import { readFileSync } from "node:fs";
import { contar, emPorcentagem, emReais, porExtenso } from "../formatos.ts";
import type { Etapa } from "../robo/tipos.ts";
import {
  concluirSemanas,
  contarOCaminho,
  emCadaCem,
  oQueMudou,
} from "./conclusoes.ts";
import type {
  AcaoDoPainel,
  Comparacao,
  ErroDoPainel,
  Painel,
  ProdutoDoPainel,
  TotaisDoPeriodo,
} from "./dados.ts";
import { Html, html } from "./html.ts";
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
        <header class="lado">
          <a class="marca" href="#visao-geral">${ROBO}Desencalha</a>
          <nav aria-label="Áreas do painel">
            <a href="#visao-geral">Início</a>
            <a href="#produtos">Produtos</a>
            <a href="#erros"
              >Erros
              ${p.erros > 0 && html`<span class="conta">${p.erros}</span>`}</a
            >
            <a href="#plano">Plano</a>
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

/** A última notícia de cada bloco vem no título; o resto só mostra de onde saiu. */
function visaoGeral(p: Painel) {
  return html`<section class="area" id="visao-geral">
    <header class="abertura">
      <h1>${resumir(p)}</h1>
      <p class="suave">
        O robô testou ${contar(p.paginasTestadas, "página", "páginas")} em
        ${quandoFoi.format(new Date(p.feitaEm))}, no computador e no celular.
      </p>
    </header>
    ${p.plano.length > 0 && comecePorAqui(p)}
    ${p.parados > 0 && dinheiroParado(p)}
    <div class="duas">
      ${caminho(p.periodo.atual, p.periodo.anterior)} ${semanas(p)}
    </div>
    ${desdeAUltima(p)}
  </section>`;
}

function resumir({ graves, parados, valorParadoCentavos }: Painel) {
  const erros =
    graves > 0 &&
    `${contar(graves, "erro impede", "erros impedem")} seus clientes de comprar`;
  const dinheiro =
    parados > 0 &&
    `${emReais(valorParadoCentavos)} estão parados em ${contar(parados, "produto", "produtos")}`;
  return (
    [erros, dinheiro].filter(Boolean).join(", e ") ||
    "Nada impede a compra, e nenhum produto está parado"
  );
}

const soNoCelular = (e: ErroDoPainel) =>
  e.telas.length === 1 && e.telas[0] === "celular";

/** De que trata uma ação: a imagem que a explica e onde vê-la na loja. */
function assuntoDe(a: AcaoDoPainel, p: Painel) {
  const erro = p.listaDeErros.find((e) => a.origem === `#erro-${e.id}`);
  if (erro) {
    return {
      imagem: erro.foto,
      alt: `Foto do erro: ${erro.descricao}`,
      tipo: soNoCelular(erro) ? "erro celular" : "erro",
      naLoja: `${p.loja}${erro.pagina}#desencalha-erro=${erro.id}`,
      detalhe: "Ver o erro",
    };
  }
  const produto = p.produtos.find((x) => a.origem === `#${x.slug}`);
  return {
    imagem: produto?.foto && p.loja + produto.foto,
    alt: "",
    tipo: "produto",
    naLoja: `${p.loja}/produto/${produto?.slug}`,
    detalhe: "Ver a comparação",
  };
}

const QUANTAS_NA_FILA = 4;

/** Uma tarefa por vez, com as próximas ao lado. O navegador troca a da vez. */
function comecePorAqui(p: Painel) {
  return html`<section class="foco" aria-labelledby="comece">
    <div class="foco-topo">
      <h2 id="comece">Comece por aqui</h2>
      <p data-andamento hidden></p>
    </div>
    <div class="foco-corpo">
      <div class="tarefas">
        ${p.plano.map((a, i) => tarefa(a, p, i > 0))}
        <div class="tudo-feito" hidden>
          <h3>Você fez tudo que estava no plano</h3>
          <p>
            Teste a loja de novo pelo robô para confirmar que os erros sumiram.
          </p>
        </div>
      </div>
      <div class="fila">
        <h3>Depois</h3>
        <ol>
          ${p.plano.map(
            (a, i) =>
              html`<li
                data-fila="${a.prioridade}"
                ${(i === 0 || i > QUANTAS_NA_FILA) && new Html("hidden")}
              >
                <button type="button">
                  <b>${a.fazer}</b><span>${a.lugar}</span>
                </button>
              </li>`,
          )}
        </ol>
        <a class="seguir" href="#plano">Ver o plano completo</a>
      </div>
    </div>
    <p class="desfazer" role="status"></p>
  </section>`;
}

function tarefa(a: AcaoDoPainel, p: Painel, escondida: boolean) {
  const { imagem, alt, tipo, naLoja, detalhe } = assuntoDe(a, p);
  return html`<article
    data-tarefa="${a.prioridade}"
    ${escondida && new Html("hidden")}
  >
    <div class="retrato ${tipo}">
      ${imagem && html`<img src="${imagem}" alt="${alt}" loading="lazy" />`}
    </div>
    <div>
      <p class="onde">
        ${a.lugar}
        ${a.quando === "agora" && html`<span class="selo grave">${GRAVIDADE.grave}</span>`}
      </p>
      <h3 tabindex="-1">${a.fazer}</h3>
      <p>${a.porque}</p>
      <div class="botoes">
        <a class="botao cheio" href="${naLoja}">Mostrar na loja</a>
        <a class="botao" href="${a.origem}">${detalhe}</a>
        <button class="botao" type="button" data-feito="${a.prioridade}" hidden>
          Já fiz
        </button>
      </div>
    </div>
  </article>`;
}

const doMaiorParaOMenor = (p: Painel) =>
  p.produtos
    .filter((x) => x.diagnostico)
    .toSorted((a, b) => b.valorEmEstoqueCentavos - a.valorEmEstoqueCentavos);

function retratoDe(x: ProdutoDoPainel, loja: string) {
  return html`<span class="retrato produto"
    >${x.foto && html`<img src="${loja}${x.foto}" alt="" loading="lazy" />`}</span
  >`;
}

function dinheiroParado(p: Painel) {
  const parados = doMaiorParaOMenor(p);
  const maior = parados[0]!.valorEmEstoqueCentavos || 1;
  return html`<section aria-labelledby="parado">
    <h2 id="parado">Onde o seu dinheiro está parado</h2>
    <p class="suave">
      O que você pagou pelo estoque de cada produto que não vende há 30 dias ou
      mais.
    </p>
    <ol class="ranking">
      ${parados.map(
        (x) =>
          html`<li>
            <a href="#${x.slug}">
              ${retratoDe(x, p.loja)}
              <span class="nome"
                ><b>${x.nome}</b>${contar(x.diasSemVender, "dia", "dias")} sem
                vender</span
              >
              <span class="valor"
                ><i
                  style="--parte:${((x.valorEmEstoqueCentavos / maior) * 100).toFixed(1)}%"
                ></i
                ><b>${emReais(x.valorEmEstoqueCentavos)}</b></span
              >
              <span class="motivo">${x.diagnostico!.causa}</span>
            </a>
          </li>`,
      )}
    </ol>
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

function produtos(p: Painel) {
  const parados = doMaiorParaOMenor(p);
  return html`<section class="area" id="produtos">
    <header class="abertura">
      <h1>
        ${
          parados.length === 0
            ? "Nenhum produto com estoque está parado"
            : `Por que ${contar(parados.length, "produto não vende", "produtos não vendem")}`
        }
      </h1>
      <p class="suave">
        Cada um é comparado com produtos da mesma categoria e de preço próximo
        que vendem bem.
      </p>
    </header>
    <div class="parados">${parados.map((x) => parado(x, p))}</div>
    <section aria-labelledby="todos">
      <h2 id="todos">Todos os produtos</h2>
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
    </section>
  </section>`;
}

function parado(x: ProdutoDoPainel, p: Painel) {
  const d = x.diagnostico!;
  const passos = p.plano.filter((a) => a.origem === `#${x.slug}`);
  const diferentes = d.comparacao.filter((c) => c.destaque);
  return html`<article id="${x.slug}">
    <header>
      ${retratoDe(x, p.loja)}
      <div>
        <h2>${x.nome}</h2>
        <p>
          <b>${emReais(x.valorEmEstoqueCentavos)}</b> parados há
          ${contar(x.diasSemVender, "dia", "dias")}
        </p>
      </div>
    </header>
    <div class="porque">
      <h3>${d.causa}</h3>
      <p>${d.explicacao}</p>
      ${
        d.outrasPistas.length > 0 &&
        html`<p>
          Também pode pesar: ${d.outrasPistas.join(", ").toLowerCase()}.
        </p>`
      }
      ${d.confianca && html`<p class="suave">Confiança ${d.confianca} nesta causa.</p>`}
      ${d.etapa && etapas(x, d.etapa)}
      ${
        d.etapa &&
        diferentes.length > 0 &&
        html`<h4>O que está diferente dos parecidos que vendem</h4>
          <dl class="diferencas">${diferentes.map(diferenca)}</dl>`
      }
      ${
        d.comparacao.length > 0 &&
        html`<details>
          <summary>
            Ver a comparação completa com
            ${contar(d.parecidos, "produto parecido", "produtos parecidos")}
          </summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Últimos 30 dias</th>
                <th scope="col">Este</th>
                <th scope="col">Parecidos</th>
              </tr>
            </thead>
            <tbody>
              ${d.comparacao.map(
                (c) =>
                  html`<tr>
                    <th scope="row">${c.nome}</th>
                    <td>${c.textoDele}</td>
                    <td>${c.textoDeles}</td>
                  </tr>`,
              )}
            </tbody>
          </table>
        </details>`
      }
    </div>
    <div class="fazer">
      <h3>O que fazer</h3>
      <ol>
        ${passos.map(
          (a) =>
            html`<li>
              <b>${a.fazer}</b>
              <p>${a.porque}</p>
            </li>`,
        )}
      </ol>
      <a class="botao" href="${p.loja}/produto/${x.slug}">Ver na loja</a>
    </div>
  </article>`;
}

/** Visita, carrinho e compra em fila, com a marca de onde a venda se perde. */
function etapas(x: ProdutoDoPainel, onde: Etapa) {
  const fila = [
    ["visita", "Visita", contar(x.visitas, "visita", "visitas")],
    [
      "carrinho",
      "Carrinho",
      `${emPorcentagem(x.taxaDeCarrinho)} vão para o carrinho`,
    ],
    [
      "compra",
      "Compra",
      x.vendas === 0 ? "nenhuma venda" : contar(x.vendas, "venda", "vendas"),
    ],
  ] as const;
  const problema = fila.findIndex(([etapa]) => etapa === onde);
  return html`<ol class="etapas">
    ${fila.map(
      ([, nome, numero], i) =>
        html`<li
          class="${i === problema ? "problema" : i > problema ? "depois" : ""}"
        >
          <b>${nome}</b><span>${numero}</span>
          <small
            >${i === problema ? "A venda se perde aqui" : i < problema ? "Normal" : "Poucos chegam"}</small
          >
        </li>`,
    )}
  </ol>`;
}

function diferenca(c: Comparacao) {
  const maior = Math.max(c.dele, c.deles) || 1;
  const barra = (classe: string, quem: string, n: number, texto: string) =>
    html`<dd class="${classe}">
      <span>${quem}</span
      ><i style="--parte:${((n / maior) * 100).toFixed(1)}%"></i><b>${texto}</b>
    </dd>`;
  return html`<div>
    <dt>${c.nome}</dt>
    ${barra("dele", "Este", c.dele, c.textoDele)}
    ${barra("deles", "Parecidos", c.deles, c.textoDeles)}
  </div>`;
}

function erros(p: Painel) {
  return html`<section class="area" id="erros">
    <header class="abertura">
      <h1>
        ${
          p.erros === 0
            ? "O robô não encontrou nenhum erro"
            : `O robô encontrou ${contar(p.erros, "erro", "erros")} na loja`
        }
      </h1>
      <p class="suave">
        Cada um foi testado 3 vezes antes de entrar aqui. O robô sabe que ele
        existe hoje, mas não desde quando.
      </p>
    </header>
    ${(["grave", "medio", "leve"] as const).map((g) => {
      const lista = p.listaDeErros.filter((e) => e.gravidade === g);
      return (
        lista.length > 0 &&
        html`<section>
          <h2>${GRAVIDADE[g]} <span class="quantos">${lista.length}</span></h2>
          <div class="provas ${g}">${lista.map((e) => prova(e, p))}</div>
        </section>`
      );
    })}
    ${
      p.inconclusos.length > 0 &&
      html`<section>
        <h2>Testes que não terminaram</h2>
        <p>Nestes casos, o robô não sabe dizer se há erro.</p>
        <ul class="simples">
          ${p.inconclusos.map((t) => html`<li>${t}</li>`)}
        </ul>
      </section>`
    }
  </section>`;
}

function prova(e: ErroDoPainel, p: Painel) {
  const acao = p.plano.find((a) => a.origem === `#erro-${e.id}`);
  return html`<article id="erro-${e.id}">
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
      <p class="onde">${e.lugar}</p>
      <h3>${e.titulo}</h3>
      <p>
        ${e.descricao}.
        ${
          e.telas.length > 1
            ? "Acontece no computador e no celular."
            : `Visto no ${e.telas[0]}.`
        }
      </p>
      ${e.instavel && html`<p><b>Erro instável:</b> às vezes acontece, às vezes não.</p>`}
      ${acao && html`<p><b>O que fazer:</b> ${acao.fazer.charAt(0).toLowerCase() + acao.fazer.slice(1)}.</p>`}
      <a class="botao" href="${p.loja}${e.pagina}#desencalha-erro=${e.id}"
        >Mostrar na loja</a
      >
    </div>
  </article>`;
}

function plano(p: Painel) {
  return html`<section class="area" id="plano">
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
  const { imagem, tipo } = assuntoDe(a, p);
  return html`<li>
    <input
      type="checkbox"
      id="passo-${a.prioridade}"
      data-passo="${a.prioridade}"
      data-chave="${a.lugar}: ${a.fazer}"
    />
    <span class="retrato ${tipo}"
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

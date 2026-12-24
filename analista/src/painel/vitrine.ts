// A área que abre o painel: os produtos em prateleiras e, ao lado, o detalhe do
// produto escolhido.
import { contar, emPorcentagem, emReais } from "../formatos.ts";
import type { Etapa } from "../robo/tipos.ts";
import {
  abrirConversa,
  concluirMes,
  concluirSemanas,
  contarOCaminho,
} from "./conclusoes.ts";
import type {
  AcaoDoPainel,
  Comparacao,
  ErroDoPainel,
  Painel,
  ProdutoDoPainel,
} from "./dados.ts";
import { html } from "./html.ts";
import { arrumarPrateleiras, type Item } from "./prateleiras.ts";
import { ROBO } from "./robo.ts";

export const SITUACAO = {
  parado: "Parado",
  vendendo: "Vendendo",
  esgotado: "Esgotado",
  "de-olho": "De olho",
};

export function vitrine(p: Painel) {
  const prateleiras = arrumarPrateleiras(p);
  const { consertar, parados, ajustar, vendendo, outros } = prateleiras;
  const { titulo, detalhe } = abrirConversa(prateleiras, p.valorParadoCentavos);
  const precisam = [...consertar, ...parados];
  const fila = [...precisam, ...ajustar];
  const todos = [...fila, ...vendendo, ...outros];
  const filtros = [
    ["todos", "Todos", p.produtos.length],
    ["precisa", "Precisam de você", precisam.length],
    ["erro", "Com erro", todos.filter((i) => i.erros.length > 0).length],
    ["parado", "Parados", p.parados],
    [
      "vendendo",
      "Vendendo",
      p.produtos.filter((x) => x.situacao === "vendendo").length,
    ],
  ] as const;
  return html`<section class="area" id="vitrine">
    <div class="conversa">
      <div class="largura">
        ${ROBO}
        <div>
          <h1>${titulo}</h1>
          <p>${detalhe}</p>
          ${precisam.length > 0 && html`<p class="andamento" role="status"></p>`}
        </div>
      </div>
    </div>
    <div class="largura">
      <div class="filtros" role="group" aria-label="Filtrar produtos" hidden>
        ${filtros.map(
          ([qual, nome, quantos], i) =>
            (i === 0 || quantos > 0) &&
            html`<button
              type="button"
              data-filtro="${qual}"
              aria-pressed="${i === 0 ? "true" : "false"}"
            >
              ${nome} ${quantos}
            </button>`,
        )}
      </div>
      <div class="loja">
        <div class="prateleiras">
          ${prateleira("consertar", "Conserte primeiro", "Clientes tentam comprar e não conseguem.", consertar, p)}
          ${prateleira("parados", "Parados no estoque", "Nenhuma venda há 30 dias ou mais.", parados, p)}
          ${prateleira("ajustar", "Arrume quando der", "A compra funciona, mas a loja fica melhor sem isto.", ajustar, p)}
          ${prateleira("vendendo", "Vendendo bem", "Do que mais vendeu para o que menos vendeu em 30 dias.", vendendo, p)}
          ${prateleira("outros", "Sem conclusão ainda", "Esgotados ou há pouco tempo no estoque.", outros, p)}
        </div>
        <aside class="detalhes" aria-label="Detalhe do produto">
          ${todos.map((item) => detalheDe(item, fila, precisam.length, p))}
        </aside>
      </div>
      ${
        p.inconclusos.length > 0 &&
        html`<section class="inconclusos">
          <h2>Testes que não terminaram</h2>
          <p>Nestes casos, o robô não sabe dizer se há erro.</p>
          <ul class="simples">
            ${p.inconclusos.map((t) => html`<li>${t}</li>`)}
          </ul>
        </section>`
      }
    </div>
    ${conclusoes(p)}
  </section>`;
}

/** As três notícias dos números, que levam à área com os gráficos. */
function conclusoes(p: Painel) {
  const { atual, anterior } = p.periodo;
  const { frase, media } = concluirSemanas(p.vendasPorSemana);
  const vendas = (n: number) => contar(n, "venda", "vendas");
  const noticias = [
    [
      contarOCaminho(atual),
      `${contar(atual.visitas, "visita", "visitas")} e ${vendas(atual.vendas)} em 30 dias`,
    ],
    media !== null && [
      frase,
      `${vendas(p.vendasPorSemana.at(-1)!.vendas)}, contra uma média de ${Math.round(media)}`,
    ],
    [
      concluirMes(p.periodo),
      `${vendas(atual.vendas)} agora, ${anterior.vendas} nos 30 dias anteriores`,
    ],
  ].filter((n) => n !== false);
  return html`<div class="conclusoes">
    <ul class="largura">
      ${noticias.map(
        ([titulo, detalhe]) =>
          html`<li>
            <a href="#numeros"><b>${titulo}</b></a
            ><span>${detalhe}</span>
          </li>`,
      )}
    </ul>
  </div>`;
}

function prateleira(
  id: string,
  titulo: string,
  explicacao: string,
  itens: Item[],
  p: Painel,
) {
  return (
    itens.length > 0 &&
    html`<section class="prateleira ${id}" aria-labelledby="${id}">
      <header>
        <h2 id="${id}">${titulo}</h2>
        <p class="suave">${explicacao}</p>
      </header>
      <ul>
        ${itens.map((item) => cartao(item, p))}
      </ul>
    </section>`
  );
}

function cartao(item: Item, p: Painel) {
  const { id, nome, produto, erros } = item;
  const grupos = [
    (erros.some((e) => e.gravidade === "grave") || produto?.diagnostico) &&
      "precisa",
    erros.length > 0 && "erro",
    produto?.situacao,
  ].filter(Boolean);
  const { texto, tipo, embaixo } = etiqueta(item);
  return html`<li data-grupos="${grupos.join(" ")}">
    <a href="#${id}" data-escolher="${id}">
      <span class="retrato ${produto ? "" : "loja-toda"}"
        >${
          produto
            ? produto.foto &&
              html`<img src="${p.loja}${produto.foto}" alt="" loading="lazy" />`
            : ROBO
        }</span
      >
      <b>${nome}</b>
      <span class="selo ${tipo}">${texto}</span>
      <small>${embaixo}</small>
    </a>
  </li>`;
}

/** Nem todo teste roda nas duas telas: só o do celular prova que é só lá. */
const ondeAcontece = ({ telas }: ErroDoPainel) =>
  telas.length > 1
    ? "No computador e no celular"
    : telas[0] === "celular"
      ? "Só no celular"
      : "Visto no computador";

function etiqueta({ produto, erros }: Item) {
  const pior = erros[0];
  if (pior && (pior.gravidade === "grave" || !produto?.diagnostico)) {
    return {
      texto: pior.titulo,
      tipo: pior.gravidade,
      embaixo:
        erros.length > 1
          ? `E mais ${contar(erros.length - 1, "erro", "erros")}`
          : ondeAcontece(pior),
    };
  }
  if (produto?.diagnostico) {
    return {
      texto: produto.diagnostico.causa,
      tipo: "parado",
      embaixo: `${emReais(produto.valorEmEstoqueCentavos)} parados`,
    };
  }
  if (produto?.situacao === "vendendo") {
    return {
      texto: contar(produto.vendas, "venda", "vendas"),
      tipo: "bom",
      embaixo: contar(produto.visitas, "visita", "visitas"),
    };
  }
  return {
    texto: produto ? SITUACAO[produto.situacao] : "",
    tipo: "",
    embaixo: contar(produto?.visitas ?? 0, "visita", "visitas"),
  };
}

function detalheDe(item: Item, fila: Item[], precisam: number, p: Painel) {
  const { id, nome, produto, erros, acoes } = item;
  const lugar = fila.indexOf(item);
  const proximo = lugar >= 0 ? fila[lugar + 1] : undefined;
  const acaoDo = (e: ErroDoPainel) =>
    acoes.find((a) => a.origem === `#erro-${e.id}`);
  return html`<article
    id="${id}"
    data-detalhe
    data-passos="${acoes.map((a) => a.prioridade).join(" ")}"
  >
    <p class="onde">
      <span>${nome}</span>
      ${lugar >= 0 && lugar < precisam && html`<span>${lugar + 1} de ${precisam}</span>`}
    </p>
    ${erros.map((e, i) =>
      detalheDoErro(
        e,
        acaoDo(e),
        p,
        !produto?.diagnostico && i === erros.length - 1,
      ),
    )}
    ${produto?.diagnostico && detalheDoParado(produto, acoes, p)}
    ${produto && acoes.length === 0 && semProblema(produto, p)}
    ${
      proximo &&
      html`<p class="proximo">
        <span>Próximo:</span>
        <a href="#${proximo.id}" data-escolher="${proximo.id}"
          >${proximo.nome}</a
        >
      </p>`
    }
  </article>`;
}

/** "Já resolvi" vale para o produto inteiro, então aparece uma vez só. */
const botoes = (naLoja: string, comResolver: boolean) =>
  html`<div class="botoes">
    <a class="botao cheio" href="${naLoja}">Mostrar na loja</a>
    ${
      comResolver &&
      html`<button class="botao" type="button" data-resolver hidden>
        Já resolvi
      </button>`
    }
  </div>`;

function detalheDoErro(
  e: ErroDoPainel,
  acao: AcaoDoPainel | undefined,
  p: Painel,
  ehOUltimo: boolean,
) {
  const soNoCelular = e.telas.length === 1 && e.telas[0] === "celular";
  return html`<section id="erro-${e.id}">
    <h2 tabindex="-1">${e.descricao}</h2>
    <div class="prova ${soNoCelular ? "celular" : ""}">
      ${
        e.video
          ? html`<video
              controls
              muted
              preload="none"
              src="${e.video}"
              poster="${e.foto}"
              aria-label="Vídeo do erro: ${e.descricao}"
            ></video>`
          : html`<a href="${e.foto}"
              ><img
                src="${e.foto}"
                alt="Foto do erro: ${e.descricao}"
                loading="lazy"
            /></a>`
      }
    </div>
    ${
      acao &&
      html`<h3>O que acontece</h3>
        <p>
          ${acao.porque.replace(`${e.descricao}. `, "")} ${ondeAcontece(e)}.
        </p>`
    }
    ${e.instavel && html`<p>Às vezes acontece, às vezes não.</p>`}
    ${
      acao &&
      html`<h3>O que fazer</h3>
        <p>${acao.fazer}. Depois, teste a loja de novo.</p>`
    }
    <p class="encaminhar">
      <a href="#nav-${e.id}">Ver o relatório técnico</a>
    </p>
    ${botoes(`${p.loja}${e.pagina}#desencalha-erro=${e.id}`, ehOUltimo)}
  </section>`;
}

function detalheDoParado(x: ProdutoDoPainel, acoes: AcaoDoPainel[], p: Painel) {
  const d = x.diagnostico!;
  const passos = acoes.filter((a) => a.origem === `#${x.slug}`);
  const diferentes = d.comparacao.filter((c) => c.destaque);
  return html`<section>
    <h2 tabindex="-1">${d.causa}</h2>
    <p>
      <b>${emReais(x.valorEmEstoqueCentavos)}</b> parados há
      ${contar(x.diasSemVender, "dia", "dias")}.
    </p>
    <h3>O que acontece</h3>
    <p>${d.explicacao}</p>
    ${
      d.outrasPistas.length > 0 &&
      html`<p>
        Também pode pesar: ${d.outrasPistas.join(", ").toLowerCase()}.
      </p>`
    }
    ${d.etapa && etapas(x, d.etapa)}
    <h3>O que fazer</h3>
    <ul class="passos">
      ${passos.map(
        (a) =>
          html`<li>
            <b>${a.fazer}</b>
            <p>${a.porque}</p>
          </li>`,
      )}
    </ul>
    <p class="encaminhar">
      <a href="#relatorio-${x.slug}">Ver o relatório do produto</a>
    </p>
    ${botoes(`${p.loja}/produto/${x.slug}`, true)}
    ${
      d.comparacao.length > 0 &&
      html`<details>
        <summary>
          Comparar com ${contar(d.parecidos, "parecido", "parecidos")} que
          ${d.parecidos === 1 ? "vende" : "vendem"}
        </summary>
        ${
          d.etapa &&
          diferentes.length > 0 &&
          html`<dl class="diferencas">${diferentes.map(diferenca)}</dl>`
        }
        <table>
          <thead>
            <tr>
              <th scope="col">Em 30 dias</th>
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
        ${d.confianca && html`<p class="suave">Confiança ${d.confianca} nesta causa.</p>`}
      </details>`
    }
  </section>`;
}

const SEM_PROBLEMA = {
  vendendo: "Está vendendo, e o robô não achou nenhum erro",
  esgotado: "Está esgotado, então não tem o que vender",
  "de-olho": "Chegou há pouco tempo, ainda é cedo para concluir",
  parado: "Está parado",
};

function semProblema(x: ProdutoDoPainel, p: Painel) {
  const linhas = [
    ["Vendas em 30 dias", x.vendas],
    ["Visitas em 30 dias", x.visitas],
    ["Vão para o carrinho", emPorcentagem(x.taxaDeCarrinho)],
    ["Unidades no estoque", x.estoque],
  ];
  return html`<section>
    <h2 tabindex="-1">${SEM_PROBLEMA[x.situacao]}</h2>
    <table>
      <tbody>
        ${linhas.map(
          ([nome, valor]) =>
            html`<tr>
              <th scope="row">${nome}</th>
              <td>${valor}</td>
            </tr>`,
        )}
      </tbody>
    </table>
    <a class="botao" href="${p.loja}/produto/${x.slug}">Ver na loja</a>
  </section>`;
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

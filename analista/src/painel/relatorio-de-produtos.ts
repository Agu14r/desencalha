// O relatório de quem cuida dos produtos: o que mudar em cada um, com os números
// que levaram a essa conclusão. Cada ação diz se é do comercial ou do conteúdo.
import { contar, emReais, porExtenso } from "../formatos.ts";
import type { Setor } from "../plano/textos.ts";
import { REGRAS } from "../regras.ts";
import type {
  AcaoDoPainel,
  Comparacao,
  Painel,
  ProdutoDoPainel,
} from "./dados.ts";
import { Html, html } from "./html.ts";
import { escolherRelatorio, linha, quandoFoi } from "./relatorio-comum.ts";

export const SETOR = { comercial: "Comercial", conteudo: "Conteúdo" } as const;
const SETORES = Object.keys(SETOR) as Setor[];
const { vendas: regras } = REGRAS;

type AcaoComSetor = AcaoDoPainel & { setor: Setor };

export interface ProdutoComAcoes {
  produto: ProdutoDoPainel;
  acoes: AcaoComSetor[];
}

/** Os produtos em que o comercial ou o conteúdo têm algo a fazer. */
export function juntarProdutos(p: Painel): ProdutoComAcoes[] {
  const produtoDoErro = new Map(
    p.listaDeErros.map((e) => [`#erro-${e.id}`, e.produto]),
  );
  const juntos = new Map<string, ProdutoComAcoes>();
  for (const acao of p.plano) {
    const { setor, origem } = acao;
    if (!setor) continue;
    const slug = produtoDoErro.get(origem) ?? origem.slice(1);
    const produto = p.produtos.find((x) => x.slug === slug);
    if (!produto) continue;
    const item = juntos.get(slug) ?? { produto, acoes: [] };
    item.acoes.push({ ...acao, setor });
    juntos.set(slug, item);
  }
  return [...juntos.values()];
}

/** "80% a menos", para a tabela que compara com os parecidos. */
export function dizerDiferenca({ dele, deles }: Comparacao): string {
  if (deles === 0) return "";
  const parte = Math.round((dele / deles - 1) * 100);
  if (parte === 0) return "igual";
  return `${Math.abs(parte)}% ${parte > 0 ? "a mais" : "a menos"}`;
}

const causaDe = ({ produto, acoes }: ProdutoComAcoes) =>
  produto.diagnostico?.causa ?? acoes[0]!.porque.split(". ")[0]!;

/** O dinheiro só está parado em produto parado. */
const dinheiroParado = ({
  diagnostico,
  valorEmEstoqueCentavos,
}: ProdutoDoPainel) => (diagnostico ? valorEmEstoqueCentavos : 0);

/** Um produto em texto comum, com as ações de um setor ou de todos. */
export function escreverProduto(
  item: ProdutoComAcoes,
  p: Painel,
  setor?: Setor,
): string {
  const { produto: x } = item;
  const d = x.diagnostico;
  const acoes = item.acoes.filter((a) => !setor || a.setor === setor);
  const conferir = acoes.find((a) => a.conferirEm)?.conferirEm;
  return [
    `${x.nome} · ${causaDe(item)}`,
    ...(d
      ? [
          `${emReais(x.valorEmEstoqueCentavos)} parados há ${contar(x.diasSemVender, "dia", "dias")}, em ${contar(x.estoque, "unidade", "unidades")}`,
          d.explicacao,
        ]
      : []),
    "",
    "O que fazer:",
    ...acoes.map((a) =>
      `- ${SETOR[a.setor]}: ${a.fazer}. ${motivoDe(a, item)}`.trim(),
    ),
    ...(conferir
      ? [`Conferir o resultado em ${porExtenso(new Date(conferir))}`]
      : []),
    ...(d && d.comparacao.length > 0
      ? [
          "",
          "Em 30 dias, este produto e os parecidos:",
          ...d.comparacao.map(
            (c) => `${c.nome}: ${c.textoDele}, contra ${c.textoDeles}`,
          ),
          `Comparado com: ${d.comparadoCom.join(", ")}`,
        ]
      : []),
    ...(d?.confianca ? [`Confiança na causa: ${d.confianca}`] : []),
    "",
    `Página: ${p.loja}/produto/${x.slug}`,
  ].join("\n");
}

/**
 * Uma linha por produto, para somar sem contar nenhum duas vezes. O ponto e
 * vírgula e a vírgula nos números são o que o Excel em português espera.
 */
export function escreverPlanilha(itens: ProdutoComAcoes[]): string {
  const nomes = [
    ...new Set(
      itens.flatMap(
        ({ produto }) =>
          produto.diagnostico?.comparacao.map(({ nome }) => nome) ?? [],
      ),
    ),
  ];
  const cabecalho = [
    "Produto",
    "Categoria",
    "Causa mais provável",
    "Confiança",
    "Ações do comercial",
    "Ações do conteúdo",
    "Dinheiro parado (R$)",
    "Unidades no estoque",
    "Dias sem vender",
    "Carrinhos em 30 dias",
    "Vendas em 30 dias",
    ...nomes.flatMap((nome) => {
      const { unidade } = medidaDe(nome);
      return [`${nome}${unidade}`, `${nome} dos parecidos${unidade}`];
    }),
  ];
  const linhas = itens.map((item): (string | number)[] => {
    const { produto: x, acoes } = item;
    const doSetor = (setor: Setor) =>
      acoes
        .filter((a) => a.setor === setor)
        .map((a) => a.fazer)
        .join(". ");
    return [
      x.nome,
      x.categoria,
      causaDe(item),
      x.diagnostico?.confianca ?? "",
      ...SETORES.map(doSetor),
      dinheiroParado(x) / 100,
      x.estoque,
      x.diasSemVender,
      x.carrinhos,
      x.vendas,
      ...nomes.flatMap((nome): (string | number)[] => {
        const c = x.diagnostico?.comparacao.find((c) => c.nome === nome);
        const { vezes } = medidaDe(nome);
        return c ? [c.dele * vezes, c.deles * vezes] : ["", ""];
      }),
    ];
  });
  return [cabecalho, ...linhas]
    .map((linha) => linha.map(escreverCelula).join(";"))
    .join("\r\n");
}

/** O preço vem em centavos, e a parte que vai para o carrinho, de 0 a 1. */
const medidaDe = (nome: string) =>
  nome === "Preço" || nome === "Frete"
    ? { unidade: " (R$)", vezes: 0.01 }
    : nome === "Vão para o carrinho"
      ? { unidade: " (%)", vezes: 100 }
      : nome === "Entrega"
        ? { unidade: " (dias)", vezes: 1 }
        : { unidade: "", vezes: 1 };

function escreverCelula(valor: string | number): string {
  if (typeof valor === "number") {
    return String(Math.round(valor * 100) / 100).replace(".", ",");
  }
  // Um nome que começa assim viraria uma conta na planilha.
  const texto = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return `"${texto.replaceAll('"', '""')}"`;
}

function contarParados(itens: ProdutoComAcoes[]): string {
  const parados = itens.filter(({ produto }) => produto.diagnostico);
  if (parados.length === 0) return "Nenhum deles está parado no estoque.";
  const valor = parados.reduce((s, x) => s + dinheiroParado(x.produto), 0);
  return `${emReais(valor)} parados no estoque, em ${contar(parados.length, "produto", "produtos")}. Cada um vem com a causa mais provável, o que mudar e os números da conclusão.`;
}

/** O motivo da ação, sem repetir o que já está escrito no alto. */
const motivoDe = (a: AcaoComSetor, item: ProdutoComAcoes) =>
  a.porque === item.produto.diagnostico?.explicacao
    ? ""
    : a.porque.replace(`${causaDe(item)}. `, "");

/** Os setores que o filtro da página usa para mostrar ou esconder. */
const paraFiltrar = (acoes: AcaoComSetor[]) =>
  ["todos", ...new Set(acoes.map((a) => a.setor))].join(" ");

export function relatorioDeProdutos(p: Painel) {
  const itens = juntarProdutos(p);
  const quando = quandoFoi.format(new Date(p.feitaEm));
  const doSetor = (setor: Setor) =>
    itens.filter(({ acoes }) => acoes.some((a) => a.setor === setor)).length;
  const produtos = (n: number) => contar(n, "produto", "produtos");
  return html`<section
    class="area largura encaminhavel"
    id="relatorio-de-produtos"
    data-aba="relatorio"
    data-titulo="Navigg, relatório de produtos"
  >
    <header class="abertura">
      ${escolherRelatorio("relatorio-de-produtos")}
      <h1>
        ${
          itens.length === 0
            ? "Nenhum produto para melhorar"
            : html`<span data-setores="todos"
                  >${produtos(itens.length)} para melhorar</span
                >
                ${SETORES.map(
                  (setor) =>
                    html`<span data-setores="${setor}" hidden
                      >${produtos(doSetor(setor))} para o
                      ${SETOR[setor].toLowerCase()}</span
                    >`,
                )}`
        }
      </h1>
      <p class="suave">
        ${(["todos", ...SETORES] as const).map(
          (setor, i) =>
            html`<span data-setores="${setor}" ${i > 0 && new Html("hidden")}
              >${contarParados(
                itens.filter(
                  ({ acoes }) =>
                    setor === "todos" || acoes.some((a) => a.setor === setor),
                ),
              )}</span
            >`,
        )}
      </p>
      ${
        itens.length > 0 &&
        html`<div
            class="filtros"
            role="group"
            aria-label="Filtrar por setor"
            hidden
          >
            <button type="button" data-setor="todos" aria-pressed="true">
              Os dois setores
            </button>
            ${SETORES.filter((setor) => doSetor(setor) > 0).map(
              (setor) =>
                html`<button
                  type="button"
                  data-setor="${setor}"
                  aria-pressed="false"
                >
                  Só ${SETOR[setor].toLowerCase()}
                </button>`,
            )}
          </div>
          <div class="botoes">
            <button class="botao cheio" type="button" data-imprimir hidden>
              Salvar em PDF
            </button>
            <button
              class="botao"
              type="button"
              data-planilha="${escreverPlanilha(itens)}"
              data-arquivo="navigg-produtos-${new Date(p.feitaEm).toLocaleDateString("sv-SE")}.csv"
              hidden
            >
              Baixar planilha
            </button>
            <button
              class="botao"
              type="button"
              data-copiar-tudo="${`O que mudar nos produtos, ${quando}`}"
              hidden
            >
              Copiar tudo
            </button>
          </div>`
      }
    </header>
    ${itens.length > 0 && resumo(itens)} ${metodo(p)}
    ${itens.map((item) => detalhe(item, p))}
  </section>`;
}

const selo = (setor: Setor) =>
  html`<span class="selo ${setor}">${SETOR[setor]}</span>`;

function resumo(itens: ProdutoComAcoes[]) {
  return html`<section class="rolar">
    <table class="resumo">
      <thead>
        <tr>
          <th scope="col">Produto</th>
          <th scope="col">Causa mais provável</th>
          <th scope="col">Dinheiro parado</th>
          <th scope="col">Quem resolve</th>
        </tr>
      </thead>
      <tbody>
        ${itens.map((item) => {
          const { produto: x, acoes } = item;
          return html`<tr data-setores="${paraFiltrar(acoes)}">
            <th scope="row"><a href="#relatorio-${x.slug}">${x.nome}</a></th>
            <td>${causaDe(item)}</td>
            <td>
              ${x.diagnostico ? emReais(dinheiroParado(x)) : "Não está parado"}
            </td>
            <td>${[...new Set(acoes.map((a) => a.setor))].map(selo)}</td>
          </tr>`;
        })}
      </tbody>
    </table>
  </section>`;
}

function metodo(p: Painel) {
  const ultimoDia = new Date(p.hoje);
  ultimoDia.setUTCDate(ultimoDia.getUTCDate() - 1);
  return html`<section class="metodo">
    <h2>Como as contas foram feitas</h2>
    <dl class="ficha">
      ${linha("Loja", p.loja)}
      ${linha("Feito em", quandoFoi.format(new Date(p.feitaEm)))}
      ${linha("Período", `${regras.diasDeHistorico} dias, até ${porExtenso(ultimoDia)}`)}
      ${linha("Parado", `Tem estoque e não vende há ${regras.diasParaParado} dias ou mais`)}
      ${linha("Parecidos", `Mesma categoria, preço entre a metade e o dobro, e pelo menos ${regras.vendasParaComparar} vendas no período`)}
      ${linha("Comparação", "Com o valor do meio dos parecidos, para um produto fora da curva não distorcer")}
      ${linha("Confiança", "Alta com uma causa só e muitos parecidos. Cai quando há mais de uma causa possível")}
    </dl>
    <p class="suave">
      As causas são as mais prováveis pelos números, não certezas. Vale testar
      uma mudança por vez e conferir na data indicada.
    </p>
  </section>`;
}

function detalhe(item: ProdutoComAcoes, p: Painel) {
  const { produto: x, acoes } = item;
  const d = x.diagnostico;
  const conferir = acoes.find((a) => a.conferirEm)?.conferirEm;
  const naLoja = `${p.loja}/produto/${x.slug}`;
  return html`<article
    class="chamado de-produto"
    id="relatorio-${x.slug}"
    data-setores="${paraFiltrar(acoes)}"
  >
    <header>
      <p><b>${x.nome}</b></p>
      <h2>${causaDe(item)}</h2>
      ${d && html`<p>${d.explicacao}</p>`}
    </header>
    <div class="relato">
      <h3>O que fazer</h3>
      <ul class="acoes">
        ${acoes.map(
          (a) =>
            html`<li data-setores="todos ${a.setor}">
              ${selo(a.setor)} <b>${a.fazer}</b>
              <p>${motivoDe(a, item)}</p>
            </li>`,
        )}
      </ul>
      <dl class="ficha">
        ${d && linha("Parado", `${emReais(x.valorEmEstoqueCentavos)} há ${contar(x.diasSemVender, "dia", "dias")}`)}
        ${linha("Estoque", contar(x.estoque, "unidade", "unidades"))}
        ${d && linha("Confiança", d.confianca ? `${d.confianca[0]!.toUpperCase()}${d.confianca.slice(1)}` : "Faltam dados para concluir")}
        ${conferir && linha("Conferir em", porExtenso(new Date(conferir)))}
        <div>
          <dt>Página</dt>
          <dd><a href="${naLoja}">${naLoja}</a></dd>
        </div>
      </dl>
    </div>
    <figure class="retrato">
      ${x.foto && html`<img src="${p.loja}${x.foto}" alt="${x.nome}" />`}
    </figure>
    ${d && d.comparacao.length > 0 && comparacao(d)}
    <div class="botoes">
      <button
        class="botao"
        type="button"
        data-copiar="${escreverProduto(item, p)}"
        data-copiar-comercial="${escreverProduto(item, p, "comercial")}"
        data-copiar-conteudo="${escreverProduto(item, p, "conteudo")}"
        hidden
      >
        Copiar este produto
      </button>
      <a class="botao" href="${naLoja}">Ver na loja</a>
    </div>
  </article>`;
}

function comparacao(d: NonNullable<ProdutoDoPainel["diagnostico"]>) {
  return html`<div class="tecnico">
    <h3>De onde vem a conclusão</h3>
    <div class="rolar">
      <table>
        <thead>
          <tr>
            <th scope="col">Em 30 dias</th>
            <th scope="col">Este</th>
            <th scope="col">Parecidos</th>
            <th scope="col">Diferença</th>
          </tr>
        </thead>
        <tbody>
          ${d.comparacao.map(
            (c) =>
              html`<tr class="${c.destaque ? "destaque" : ""}">
                <th scope="row">${c.nome}</th>
                <td>${c.textoDele}</td>
                <td>${c.textoDeles}</td>
                <td>${dizerDiferenca(c)}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>
    <p>Comparado com: ${d.comparadoCom.join(", ")}.</p>
  </div>`;
}

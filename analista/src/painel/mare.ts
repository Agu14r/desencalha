// O mapa da maré: produto parado fica na areia, produto que vende fica na água.
import { contar, emReais } from "../formatos.ts";
import { REGRAS } from "../regras.ts";
import type { ProdutoDoPainel } from "./dados.ts";
import { Html, html } from "./html.ts";

const LARGURA = 1200;
const ALTURA = 400;
const LINHA_DA_AGUA = 262;
const MAXIMO_DE_BANDEIRAS = 6;
const MENOR_MASTRO = 62;

/** A altura da areia em cada ponto, de cima para baixo. */
const alturaDaAreia = (x: number) => 196 + (x / 520) ** 1.6 * 62;

interface Barco {
  produto: ProdutoDoPainel;
  x: number;
  y: number;
  tamanho: number;
  mastro: number;
  bandeira: boolean;
}

export function posicionar(produtos: ProdutoDoPainel[]): Barco[] {
  const maiorValor = Math.max(
    1,
    ...produtos.map((p) => p.valorEmEstoqueCentavos),
  );
  const tamanho = (p: ProdutoDoPainel) =>
    30 + 42 * Math.sqrt(p.valorEmEstoqueCentavos / maiorValor);

  const parados = produtos.filter((p) => p.situacao === "parado");
  const { diasParaParado } = REGRAS.vendas;
  const maisDias = Math.max(60, ...parados.map((p) => p.diasSemVender));
  const comBandeira = new Set(
    parados
      .toSorted((a, b) => b.valorEmEstoqueCentavos - a.valorEmEstoqueCentavos)
      .slice(0, MAXIMO_DE_BANDEIRAS),
  );
  const naAreia = parados
    .toSorted((a, b) => b.diasSemVender - a.diasSemVender)
    .map((produto) => {
      const parte =
        (maisDias - produto.diasSemVender) / (maisDias - diasParaParado);
      const x = 60 + parte * 440;
      return {
        produto,
        x,
        y: alturaDaAreia(x),
        tamanho: tamanho(produto),
        mastro: MENOR_MASTRO,
        bandeira: comBandeira.has(produto),
      };
    });
  // A bandeira de um barco passa por cima do próximo. Por isso o da esquerda
  // sempre tem o mastro mais alto, a não ser que o próximo esteja longe.
  const comMastro = naAreia.filter((b) => b.bandeira);
  for (let i = comMastro.length - 2; i >= 0; i--) {
    const [barco, proximo] = [comMastro[i]!, comMastro[i + 1]!];
    if (proximo.x - barco.x < 170) barco.mastro = proximo.mastro + 46;
  }

  const outros = produtos
    .filter((p) => p.situacao !== "parado")
    .toSorted((a, b) => a.vendas - b.vendas);
  const comVenda = outros.map((p) => p.vendas).filter((v) => v > 0);
  const [menos, mais] = [Math.min(...comVenda), Math.max(...comVenda)];
  const naAgua = outros.map((produto, i) => ({
    produto,
    // Quem não vendeu, mas também não está parado, fica na beira.
    x:
      produto.vendas === 0
        ? 640 + (i % 3) * 22
        : 760 + ((produto.vendas - menos) / Math.max(mais - menos, 1)) * 390,
    // Três fileiras, para os barcos com vendas parecidas não se cobrirem.
    y: LINHA_DA_AGUA + 16 + (i % 3) * 42,
    tamanho: tamanho(produto),
    mastro: MENOR_MASTRO,
    // Na água, só quem mais vende ganha bandeira.
    bandeira: produto.vendas > 0 && i === outros.length - 1,
  }));
  return [...naAreia, ...naAgua];
}

const CASCO = new Html(
  `<svg viewBox="0 0 80 44" aria-hidden="true"><path d="M40 2v22" stroke="#0f2a3d" stroke-width="3"/><path d="M43 3l22 19H43z" fill="#fff"/><path d="M37 8L20 22h17z" fill="#f3f7f8"/><path class="casco" d="M4 25h72l-9 14q-2 3-6 3H19q-4 0-6-3z"/><path d="M4 25h72l-2.500 4H6.500z" fill="#fff"/></svg>`,
);

export function mapaDaMare(produtos: ProdutoDoPainel[]) {
  const areia = Array.from({ length: 11 }, (_, i) => {
    const x = i * 52;
    return `${x} ${alturaDaAreia(x).toFixed(1)}`;
  }).join("L");
  const barcos = posicionar(produtos);
  // Espaço no céu para a bandeira mais alta não ser cortada.
  const folga = Math.max(0, ...barcos.map((b) => b.mastro - 180));
  return html`<div class="mare" style="margin-top:${folga}px">
    <svg viewBox="0 0 ${LARGURA} ${ALTURA}" aria-hidden="true">
      <defs>
        <linearGradient id="agua" x1="0" x2="1">
          <stop offset="0.35" stop-color="#8fd3dc" />
          <stop offset="1" stop-color="#1c7690" />
        </linearGradient>
        <linearGradient id="areia" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#f6dfa6" />
          <stop offset="1" stop-color="#e2be78" />
        </linearGradient>
      </defs>
      <path d="M0 262H1200V400H0z" fill="url(#agua)" />
      <path d="M${new Html(areia)}Q600 285 690 400H0z" fill="url(#areia)" />
      <path
        d="M528 262Q606 288 696 400"
        fill="none"
        stroke="#fff"
        stroke-width="5"
        opacity=".75"
      />
      <path
        d="M700 296q14-7 28 0t28 0M980 282q14-7 28 0t28 0M860 372q14-7 28 0t28 0M1090 352q14-7 28 0t28 0"
        fill="none"
        stroke="#fff"
        stroke-width="3"
        opacity=".45"
      />
    </svg>
    ${barcos.map(
      ({ produto: p, x, y, tamanho, mastro, bandeira }) =>
        html`<a
          class="barco ${p.situacao} ${x > 900 && "da-direita"}"
          href="#${p.slug}"
          title="${descrever(p)}"
          style="left:${((x / LARGURA) * 100).toFixed(2)}%;top:${((y / ALTURA) * 100).toFixed(2)}%;width:${tamanho.toFixed(0)}px;--mastro:${mastro}px"
          >${
            bandeira
              ? html`<span class="bandeira"
                  ><b>${p.nome}</b
                  >${p.situacao === "parado" ? emReais(p.valorEmEstoqueCentavos) : contar(p.vendas, "venda", "vendas")}</span
                >`
              : html`<span class="so-leitor">${p.nome}</span>`
          }${CASCO}</a
        >`,
    )}
    <span class="regua" style="left:2%">mais tempo parado</span>
    <span class="regua" style="left:30%">parado há 30 dias</span>
    <span class="regua clara" style="left:61%">vende pouco</span>
    <span class="regua clara" style="right:2%">vende mais</span>
  </div>`;
}

const descrever = (p: ProdutoDoPainel) =>
  p.situacao === "parado"
    ? `${p.nome}: ${emReais(p.valorEmEstoqueCentavos)}, há ${contar(p.diasSemVender, "dia", "dias")} sem vender`
    : p.situacao === "esgotado"
      ? `${p.nome}: esgotado`
      : `${p.nome}: ${contar(p.vendas, "venda", "vendas")} em 30 dias`;

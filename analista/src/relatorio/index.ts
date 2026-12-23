import type { DadosDaAnalise } from "../analisar.ts";
import {
  contar,
  emNumero,
  emPorcentagem,
  emReais,
  porExtenso,
} from "../formatos.ts";
import type { Acao } from "../plano/montar.ts";
import {
  explicarDiagnostico,
  NOME_DA_CAUSA,
  NOME_DO_ERRO,
} from "../plano/textos.ts";
import { REGRAS } from "../regras.ts";
import { capaDoVideo } from "../robo/execucao.ts";
import type { ErroEncontrado } from "../robo/tipos.ts";
import { taxaDeCarrinho } from "../vendas/analise.ts";
import type { Diagnostico } from "../vendas/diagnostico.ts";
import type { Pista } from "../vendas/tipos.ts";
import { ESTILOS } from "./estilos.ts";
import { Html, html } from "./html.ts";

const NOME_DA_GRAVIDADE = {
  grave: "Impede a compra",
  medio: "Atrapalha a compra",
  leve: "Não atrapalha a compra",
};
const NOME_DA_CONFIANCA = { alta: "alta", media: "média", baixa: "baixa" };

/** A página completa do relatório, que abre em qualquer navegador. */
export function escreverRelatorio(dados: DadosDaAnalise): string {
  const { hoje, robo, diagnosticos, plano, nomes } = dados;
  const { diasDeHistorico, diasParaParado } = REGRAS.vendas;
  // A mesma ordem do plano, para os dois se lerem juntos.
  const erros = plano.flatMap(({ origem }) => origem.erro ?? []);

  return html`<!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Relatório da loja, ${porExtenso(hoje)}</title>
        <style>
          ${new Html(ESTILOS)}
        </style>
      </head>
      <body>
        <main>
          <header>
            <h1>Relatório da loja</h1>
            <p class="resumo">${resumir(diagnosticos, erros)}</p>
            <p class="suave">
              Números até ${porExtenso(new Date(hoje.getTime() - 1))}. O robô
              testou ${contar(robo.paginasTestadas, "página", "páginas")}, no
              computador e no celular, sem concluir nenhuma compra.
            </p>
            <p class="suave">
              Exemplo com uma loja falsa e números inventados.
              <a href="https://github.com/Agu14r/desencalha"
                >Conheça o projeto</a
              >.
            </p>
          </header>

          <section>
            <h2>O que fazer, por ordem de importância</h2>
            ${
              plano.length === 0
                ? html`<p>
                    Nada a fazer: nenhum produto parado e nenhum erro
                    encontrado.
                  </p>`
                : html`<ol class="plano">
                    ${plano.map((acao) => itemDoPlano(acao, erros, nomes))}
                  </ol>`
            }
          </section>

          <section>
            <h2>Erros na loja</h2>
            ${
              erros.length === 0
                ? html`<p>O robô não encontrou nenhum erro.</p>`
                : html`<p class="suave">
                      Cada erro foi testado ${REGRAS.robo.tentativas} vezes
                      antes de entrar aqui. O robô sabe que ele existe hoje, mas
                      não desde quando.
                    </p>
                    ${erros.map((erro, i) => itemDeErro(erro, i, nomes))}`
            }
            ${
              robo.inconclusos.length > 0 &&
              html`<div class="item">
                <h3>Testes que não terminaram</h3>
                <p>Nestes casos, o robô não sabe dizer se há erro.</p>
                <ul>
                  ${robo.inconclusos.map((t) => html`<li>${t}</li>`)}
                </ul>
              </div>`
            }
          </section>

          <section>
            <h2>Produtos parados</h2>
            <p class="suave">
              Têm estoque e estão há ${diasParaParado} dias ou mais sem vender.
              O valor parado é o que você pagou pelas peças.
            </p>
            ${
              diagnosticos.length === 0
                ? html`<p>Nenhum produto parado.</p>`
                : diagnosticos.map((d) => itemDeProduto(d, erros))
            }
          </section>

          <section>
            <h2>Como ler este relatório</h2>
            <p>
              As causas são as mais prováveis pelos números, não certezas. A
              confiança diz o quanto os dados sustentam cada uma.
            </p>
            <p>
              A comparação usa os últimos ${diasDeHistorico} dias e produtos da
              mesma categoria, de preço próximo, que vendem bem. Os números
              deles são o valor do meio, para um produto fora do comum não
              distorcer a conta.
            </p>
            <p>O sistema só sugere. Quem decide é você.</p>
          </section>
        </main>
      </body>
    </html> `.texto;
}

function resumir(diagnosticos: Diagnostico[], erros: ErroEncontrado[]): string {
  const valor = diagnosticos.reduce((s, d) => s + d.valorParadoCentavos, 0);
  const graves = erros.filter((e) => e.gravidade === "grave").length;
  const parados =
    diagnosticos.length === 0
      ? "Nenhum produto parado"
      : `${emReais(valor)} parados em ${contar(diagnosticos.length, "produto", "produtos")}`;
  const impedem =
    graves === 0
      ? "nenhum erro que impede a compra"
      : contar(
          graves,
          "erro que impede a compra",
          "erros que impedem a compra",
        );
  return `${parados} e ${impedem}.`;
}

type Nomes = DadosDaAnalise["nomes"];

const nomeDoLugar = (erro: ErroEncontrado, nomes: Nomes) =>
  erro.produto ? (nomes.get(erro.produto) ?? erro.produto) : "Loja toda";

function itemDoPlano(acao: Acao, erros: ErroEncontrado[], nomes: Nomes) {
  const { erro, diagnostico } = acao.origem;
  const [endereco, nome] = erro
    ? [`#erro-${erros.indexOf(erro) + 1}`, nomeDoLugar(erro, nomes)]
    : [`#${diagnostico.produto.slug}`, diagnostico.produto.nome];
  return html`<li>
    <span class="ordem">${acao.prioridade}</span>
    <div>
      <h3>${acao.oQueFazer}</h3>
      <p><a href="${endereco}">${nome}</a>. ${acao.porQue}</p>
      <p class="suave">
        ${acao.conferirEm ? `Confira o resultado em ${porExtenso(acao.conferirEm)}.` : "Depois do conserto, rode a análise de novo."}
      </p>
    </div>
  </li> `;
}

function itemDeErro(erro: ErroEncontrado, i: number, nomes: Nomes) {
  return html`<article class="item erro" id="erro-${i + 1}">
    <div>
      <h3>${NOME_DO_ERRO[erro.tipo]}: ${nomeDoLugar(erro, nomes)}</h3>
      <p>
        <span class="etiqueta ${erro.gravidade}"
          >${NOME_DA_GRAVIDADE[erro.gravidade]}</span
        >
      </p>
      <p>${erro.descricao}.</p>
      <p class="suave">
        Onde: ${erro.pagina === "/" ? "página inicial" : erro.pagina}. Visto no
        ${erro.telas.join(" e no ")}.
      </p>
      ${erro.situacao === "instavel" && html`<p><strong>Erro instável:</strong> às vezes acontece, às vezes não.</p>`}
    </div>
    <video
      controls
      muted
      preload="metadata"
      src="provas/${erro.prova}"
      poster="provas/${capaDoVideo(erro.prova)}"
      aria-label="Vídeo do erro: ${erro.descricao}"
    ></video>
  </article> `;
}

function itemDeProduto(d: Diagnostico, erros: ErroEncontrado[]) {
  const { produto: p, parecidos } = d;
  const outras = d.pistas.filter((pista) => pista !== d.causa);
  return html`<article class="item" id="${p.slug}">
    <h3>${p.nome}</h3>
    <p>
      ${emReais(d.valorParadoCentavos)} parados, há
      ${contar(d.diasParado, "dia", "dias")} sem vender.
    </p>
    <p>${explicarDiagnostico(d)}</p>
    <div class="conclusao">
      <p>
        <strong
          >${d.confianca ? `Causa mais provável: ${NOME_DA_CAUSA[d.causa].toLowerCase()}` : NOME_DA_CAUSA[d.causa]}</strong
        >
      </p>
      ${d.confianca && html`<p>Confiança ${NOME_DA_CONFIANCA[d.confianca]}.</p>`}
      ${outras.length > 0 && html`<p>Também pode pesar: ${outras.map((o) => NOME_DA_CAUSA[o].toLowerCase()).join(", ")}.</p>`}
      ${d.erroGrave && html`<p>Conserte antes de tudo: <a href="#erro-${erros.indexOf(d.erroGrave) + 1}">${d.erroGrave.descricao}</a>.</p>`}
    </div>
    ${
      parecidos.quantidade > 0 &&
      html`<div class="tabela">
        <table>
          <thead>
            <tr>
              <th scope="col">Comparação</th>
              <th scope="col">Este produto</th>
              <th scope="col">
                ${contar(parecidos.quantidade, "parecido", "parecidos")}
              </th>
            </tr>
          </thead>
          <tbody>
            ${linhasDaComparacao(d).map(
              ([nome, dele, deles, destaque]) =>
                html`<tr class="${destaque && "pista"}">
                  <th scope="row">${nome}</th>
                  <td>${dele}</td>
                  <td>${deles}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </div>`
    }
  </article> `;
}

function linhasDaComparacao({
  produto: p,
  parecidos,
  pistas,
  resultado,
}: Diagnostico): [string, string, string, boolean][] {
  const tem = (pista: Pista) => pistas.includes(pista);
  return [
    [
      "Visitas",
      emNumero(p.visitas),
      emNumero(parecidos.visitas),
      resultado.etapa === "visita",
    ],
    [
      "Vão para o carrinho",
      emPorcentagem(taxaDeCarrinho(p)),
      emPorcentagem(parecidos.taxaDeCarrinho),
      resultado.etapa === "carrinho",
    ],
    [
      "Preço",
      emReais(p.precoCentavos),
      emReais(parecidos.precoCentavos),
      tem("preco-alto"),
    ],
    [
      "Fotos",
      emNumero(p.fotos),
      emNumero(parecidos.fotos),
      tem("poucas-fotos"),
    ],
    [
      "Frete",
      emReais(p.freteCentavos),
      emReais(parecidos.freteCentavos),
      tem("frete-caro"),
    ],
    [
      "Entrega",
      contar(p.prazoEntregaDias, "dia", "dias"),
      contar(parecidos.prazoEntregaDias, "dia", "dias"),
      tem("entrega-demorada"),
    ],
  ];
}

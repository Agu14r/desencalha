// A área que se encaminha: os erros com o que a equipe técnica precisa para
// repetir e consertar cada um, sem abrir o resto do painel.
import { contar } from "../formatos.ts";
import type { ErroDoPainel, Painel } from "./dados.ts";
import { html } from "./html.ts";

const GRAVIDADE = {
  grave: "Impede a compra",
  medio: "Atrapalha a compra",
  leve: "Não impede a compra",
} as const satisfies Record<ErroDoPainel["gravidade"], string>;

const quandoFoi = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeStyle: "short",
});

const codigo = ({ id }: ErroDoPainel) => `NAV-${id}`;

const repeticao = ({ vezes, tentativas }: ErroDoPainel) =>
  `Falhou em ${vezes} de ${tentativas} tentativas`;

const emQueTelas = ({ telas }: ErroDoPainel, { ambiente }: Painel) =>
  telas
    .map((tela) => `${tela} (${ambiente.telas[tela]})`)
    .join(" e ")
    .replace(/^c/, "C");

const lista = (linhas: string[]) => linhas.join("\n");

/** Um erro em texto comum, para colar em uma mensagem ou em uma tarefa. */
export function escreverErro(e: ErroDoPainel, p: Painel): string {
  const { passos, esperado, aconteceu, dados } = e.tecnico;
  return lista([
    `${codigo(e)} · ${e.titulo} · ${GRAVIDADE[e.gravidade]}`,
    `${e.lugar}: ${e.descricao}`,
    "",
    `Página: ${p.loja}${e.pagina}`,
    `Telas: ${emQueTelas(e, p)}`,
    "",
    "Como repetir:",
    ...passos.map((passo, i) => `${i + 1}. ${passo}`),
    "",
    `Esperado: ${esperado}`,
    `Aconteceu: ${aconteceu}`,
    `Repetição: ${repeticao(e)}`,
    ...(dados.length > 0 ? ["", "Dados técnicos:"] : []),
    ...dados.map(([nome, valor]) => `${nome}: ${valor}`),
    ...(e.alvo ? [`Seletor: ${e.alvo}`] : []),
    "",
    `Testado em ${quandoFoi.format(new Date(p.feitaEm))}, no ${p.ambiente.navegador}`,
  ]);
}

export function relatorio(p: Painel) {
  const erros = p.listaDeErros;
  const quando = quandoFoi.format(new Date(p.feitaEm));
  return html`<section class="area largura" id="relatorio">
    <header class="abertura">
      <h1>
        ${
          erros.length === 0
            ? "Nenhum erro para encaminhar"
            : `${contar(erros.length, "erro", "erros")} para o desenvolvimento`
        }
      </h1>
      <p class="suave">
        ${
          erros.length === 0
            ? "O robô não achou nenhum erro nesta análise."
            : `${p.graves === 0 ? "Nenhum impede" : contar(p.graves, "impede", "impedem")} a compra. Cada erro vem com o que é preciso para repetir e consertar.`
        }
      </p>
      ${
        erros.length > 0 &&
        html`<div class="botoes">
          <button class="botao cheio" type="button" data-imprimir hidden>
            Salvar em PDF
          </button>
          <button
            class="botao"
            type="button"
            data-copiar-tudo="${`Erros da loja para o desenvolvimento, ${quando}`}"
            hidden
          >
            Copiar tudo
          </button>
        </div>`
      }
    </header>
    ${erros.length > 0 && resumo(p)}
    <section class="metodo">
      <h2>Como foi testado</h2>
      <dl class="ficha">
        ${linha("Loja", p.loja)} ${linha("Quando", quando)}
        ${linha("Navegador", p.ambiente.navegador)}
        ${linha("Telas", `Computador (${p.ambiente.telas.computador}) e celular (${p.ambiente.telas.celular})`)}
        ${linha("Páginas", p.paginasTestadas)}
      </dl>
      <p class="suave">
        O robô repete tudo que falha. Uma falha que não se repete fica fora
        deste relatório.
      </p>
      ${
        p.inconclusos.length > 0 &&
        html`<h3>Testes que não terminaram</h3>
          <ul class="simples">
            ${p.inconclusos.map((teste) => html`<li>${teste}</li>`)}
          </ul>`
      }
    </section>
    ${erros.map((e) => item(e, p))}
  </section>`;
}

const linha = (nome: string, valor: string | number) =>
  html`<div>
    <dt>${nome}</dt>
    <dd>${valor}</dd>
  </div>`;

const selo = ({ gravidade }: ErroDoPainel) =>
  html`<span class="selo ${gravidade}">${GRAVIDADE[gravidade]}</span>`;

function resumo(p: Painel) {
  return html`<section class="rolar">
    <table class="resumo">
      <thead>
        <tr>
          <th scope="col">Código</th>
          <th scope="col">Erro</th>
          <th scope="col">Onde</th>
          <th scope="col">Gravidade</th>
        </tr>
      </thead>
      <tbody>
        ${p.listaDeErros.map(
          (e) =>
            html`<tr>
              <td><a href="#nav-${e.id}">${codigo(e)}</a></td>
              <th scope="row">${e.titulo}</th>
              <td>${e.lugar}</td>
              <td>${selo(e)}</td>
            </tr>`,
        )}
      </tbody>
    </table>
  </section>`;
}

function item(e: ErroDoPainel, p: Painel) {
  const { passos, esperado, aconteceu, dados } = e.tecnico;
  const naLoja = p.loja + e.pagina;
  return html`<article class="chamado" id="nav-${e.id}">
    <header>
      <p><b>${codigo(e)}</b> ${selo(e)}</p>
      <h2>${e.descricao}</h2>
      <p class="suave">${e.lugar}</p>
    </header>
    <div class="relato">
      <h3>Como repetir</h3>
      <ol class="numerados">
        ${passos.map((passo) => html`<li>${passo}</li>`)}
      </ol>
      <dl class="ficha">
        ${linha("Esperado", esperado)} ${linha("Aconteceu", aconteceu)}
        ${linha("Repetição", repeticao(e))} ${linha("Telas", emQueTelas(e, p))}
        <div>
          <dt>Página</dt>
          <dd><a href="${naLoja}">${naLoja}</a></dd>
        </div>
      </dl>
    </div>
    <figure>
      <a href="${e.foto}"
        ><img src="${e.foto}" alt="Foto do erro: ${e.descricao}"
      /></a>
    </figure>
    ${
      (dados.length > 0 || e.alvo) &&
      html`<div class="tecnico">
        <h3>Dados técnicos</h3>
        <dl>
          ${dados.map(([nome, valor]) => linha(nome, valor))}
          ${e.alvo && linha("Seletor", e.alvo)}
        </dl>
      </div>`
    }
    <div class="botoes">
      <button
        class="botao"
        type="button"
        data-copiar="${escreverErro(e, p)}"
        hidden
      >
        Copiar ${codigo(e)}
      </button>
      <a class="botao" href="${e.video ?? e.foto}" download
        >${e.video ? "Baixar o vídeo" : "Baixar a foto"}</a
      >
    </div>
  </article>`;
}

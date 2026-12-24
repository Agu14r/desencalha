// @ts-check
// O robô que aparece na loja. A loja só carrega este arquivo; o resto acontece
// aqui, em um pedaço isolado da página (shadow DOM), para um não mexer no visual
// do outro. Cliente nenhum vê o robô: ele só aparece para quem tem a chave.
(() => {
  /** @import {Painel, AcaoDoPainel, ErroDoPainel, ProdutoDoPainel} from "../dados.ts" */
  /** @import {Andamento} from "../../robo/tipos.ts" */
  /** @typedef {{andamento: Andamento | null, falha: string | null, ultima: string | null}} Estado */
  /** @typedef {"resumo" | "erros" | "numeros"} Aba */

  const script = /** @type {HTMLScriptElement} */ (document.currentScript);
  const painel = new URL(".", script.src).href;
  // No exemplo publicado não há servidor: os resultados já estão prontos.
  const { exemplo, base = "" } = script.dataset;
  const CHAVE = "desencalha-chave";
  const ONDE_PAROU = "desencalha-aberto";

  const lerDoEndereco = () => {
    const [, nome, valor] =
      /^#(desencalha(?:-erro)?)=([\w-]+)$/.exec(location.hash) ?? [];
    if (nome) {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    }
    return { nome, valor };
  };
  const chegada = lerDoEndereco();
  if (chegada.nome === "desencalha" && chegada.valor) {
    localStorage.setItem(CHAVE, chegada.valor);
  }
  const chave = localStorage.getItem(CHAVE);
  if (!chave && exemplo === undefined) return;

  /** @type {Painel | null} */
  let dados = null;
  /** De onde vêm as fotos e a página completa. */
  let pasta = "";
  /** A última pasta que o robô já tentou ler. */
  let tentada = "";
  /** @type {Estado} */
  let estado = { andamento: null, falha: null, ultima: null };
  /** @type {string | null} */
  let problema = null;
  let carregando = true;
  let acabouDeTestar = false;

  /** @type {{aberto: boolean, aba: Aba, erro: number, passo: number, conhecido: boolean}} */
  let tela = {
    aberto: false,
    aba: "resumo",
    erro: 0,
    passo: 0,
    conhecido: false,
  };
  try {
    tela = {
      ...tela,
      ...JSON.parse(sessionStorage.getItem(ONDE_PAROU) ?? "{}"),
    };
  } catch {
    // Começa fechado.
  }
  if (chegada.nome || (exemplo !== undefined && !sessionStorage[ONDE_PAROU])) {
    tela.aberto = true;
  }
  if (chegada.nome === "desencalha-erro") {
    tela.aba = "erros";
    tela.erro = Number(chegada.valor) - 1;
  }

  // Desenho

  /**
   * Cria um elemento. Os textos entram sempre como texto, nunca como código.
   * @param {string} nome
   * @param {Record<string, unknown>} atributos
   * @param {(Node | string | number | false | null | undefined)[]} filhos
   */
  const cria = (nome, atributos = {}, ...filhos) => {
    const elemento = document.createElement(nome);
    for (const [atributo, valor] of Object.entries(atributos)) {
      if (typeof valor === "function") {
        elemento.addEventListener(
          atributo,
          /** @type {EventListener} */ (valor),
        );
      } else if (valor !== false && valor != null) {
        elemento.setAttribute(atributo, String(valor));
      }
    }
    for (const filho of filhos) {
      if (filho === false || filho == null) continue;
      elemento.append(typeof filho === "number" ? String(filho) : filho);
    }
    return elemento;
  };

  const ROBO = `<svg viewBox="0 0 96 96" aria-hidden="true"><g class="corpo"><circle class="luz" cx="48" cy="11" r="7" fill="#ffd24a"/><path d="M45 17h6v11h-6z" fill="#0f2a3d"/><path d="M34 26h28l11 50H23z" fill="#e23d28"/><path d="M52 26h10l11 50H57z" fill="#b92a1b"/><path d="M31.500 38h33l4 18h-41z" fill="#fff"/><rect x="33" y="40" width="30" height="14" rx="7" fill="#0f2a3d"/><g class="olhos" fill="#fff"><circle cx="42" cy="47" r="3.500"/><circle cx="54" cy="47" r="3.500"/></g><path d="M12 74q36-10 72 0l-5 11q-31 8-62 0z" fill="#0f2a3d"/></g><path class="onda" d="M2 84q8-7 15.300 0t15.300 0 15.300 0 15.300 0 15.300 0 15.300 0V96H2z" fill="#4fb0c6"/></svg>`;
  const robo = () => {
    const caixa = cria("span", { class: "robo" });
    caixa.innerHTML = ROBO;
    return caixa;
  };

  const ESTILOS = `
:host { all: initial; }
* { box-sizing: border-box; min-width: 0; }
.tudo { position: fixed; z-index: 2147483000; right: max(1rem, env(safe-area-inset-right)); bottom: 0; color: #0f2a3d; font: 16px/1.45 Figtree, "Segoe UI", sans-serif; text-align: left; }
button, a { color: inherit; font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #c92d1c; outline-offset: 2px; }
p, h2, h3, ol, dl, dd { margin: 0; padding: 0; }
ol { list-style: none; }
.robo { display: block; }
.robo svg { display: block; width: 100%; overflow: visible; }
.chamar { position: relative; display: block; width: 84px; margin-left: auto; padding: 0 0 6px; border: 0; background: none; filter: drop-shadow(0 3px 5px #0f2a3d55); }
.corpo { transform-origin: 48px 84px; animation: boiar 4s ease-in-out infinite; }
.olhos { translate: var(--olhar-x, 0) var(--olhar-y, 0); transition: translate 0.12s ease-out; transform-origin: 48px 47px; animation: piscar 5s infinite; }
.testando .luz { animation: acender 0.8s steps(2) infinite; }
@keyframes boiar { 50% { transform: translateY(3px) rotate(5deg); } }
@keyframes piscar { 0%, 94%, 100% { transform: none; } 97% { transform: scaleY(0.1); } }
@keyframes acender { 50% { fill: #fff; } }
.numero { position: absolute; top: 14px; left: 2px; min-width: 28px; height: 28px; padding: 0 6px; border-radius: 14px; background: #0f2a3d; color: #fff; font-weight: 700; line-height: 28px; text-align: center; }
.janela { display: flex; flex-direction: column; width: min(384px, calc(100vw - 2rem)); height: min(620px, calc(100dvh - 2rem)); margin-bottom: 1rem; overflow: hidden; background: #fff; border-radius: 24px; box-shadow: 0 18px 50px #0f2a3d59; }
.topo { position: relative; flex: none; display: grid; grid-template-columns: 76px 1fr 44px; align-items: end; gap: 12px; padding: 14px 10px 0 16px; background: linear-gradient(#bfe3ec 78%, #4fb0c6 78%); }
.topo .robo { margin-bottom: -4px; }
.topo .onda { fill: none; }
.fala { align-self: center; padding-bottom: 26px; font-size: 1.12rem; font-weight: 700; line-height: 1.25; }
.fechar { align-self: start; width: 44px; height: 44px; border: 0; background: none; font-size: 1.6rem; line-height: 1; }
.abas { flex: none; display: flex; padding: 0 16px; background: #0f2a3d; color: #fff; }
.abas button { flex: 1; min-height: 46px; padding: 0; border: 0; border-bottom: 4px solid transparent; background: none; font-weight: 600; }
.abas [aria-selected="true"] { border-color: #f6dfa6; }
.meio { flex: 1; overflow-y: auto; padding: 18px 16px; overscroll-behavior: contain; }
.pe { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 12px 16px 14px; border-top: 1px solid #d5dfe3; }
.pe > :first-child:nth-last-child(odd) { grid-column: 1 / -1; }
.botao { display: grid; place-items: center; min-height: 46px; padding: 6px 16px; border: 2px solid #0f2a3d; border-radius: 46px; background: #fff; font-weight: 700; line-height: 1.15; text-align: center; text-decoration: none; }
.botao.cheio { background: #0f2a3d; color: #fff; }
.botao:not(:disabled):hover { background: #d9eef2; }
.botao.cheio:hover { border-color: #1c7690; background: #1c7690; }
.botao:disabled { opacity: 0.55; cursor: default; }
.botao.largo { width: 100%; margin-top: 12px; }
.suave { color: #4c6371; }
h3 { margin: 20px 0 2px; font-size: 1.05rem; font-weight: 800; }
.cabeca { display: flex; align-items: center; justify-content: space-between; min-height: 30px; margin-bottom: 8px; }
.cabeca h3 { margin: 0; font-size: 1.2rem; }
.simples { min-height: 30px; padding: 0; border: 0; background: none; color: #4c6371; text-decoration: underline; text-underline-offset: 3px; }
.retrato { display: block; width: 100%; height: 150px; margin-bottom: 12px; border: 1px solid #d5dfe3; border-radius: 14px; background: #e6f1f4; object-fit: cover; object-position: bottom; }
.retrato.produto { border: 0; object-fit: cover; object-position: center; }
.onde { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; color: #4c6371; }
.tarefa { scroll-margin-top: 18px; }
.tarefa .titulo { margin: 4px 0; }
.titulo:focus { outline: none; }
.depois { color: #4c6371; font-size: 1rem; font-weight: 600; }
.passos li + li { border-top: 1px solid #d5dfe3; }
.passos button { display: grid; width: 100%; padding: 10px 0 8px; border: 0; background: none; line-height: 1.3; text-align: left; }
.passos button:hover b { text-decoration: underline; text-underline-offset: 3px; }
.parado { display: grid; margin-top: 14px; padding: 12px 14px; border-radius: 14px; background: #f6dfa6; line-height: 1.35; text-decoration: none; }
.parado b { font-size: 1.35rem; font-weight: 800; }
.parado u { font-weight: 700; text-underline-offset: 3px; }
.aqui { margin: -18px -16px 18px; padding: 14px 16px; background: #d9eef2; }
.aqui h3 { margin-top: 0; }
.foto { display: block; width: 100%; height: 170px; margin-bottom: 12px; border: 1px solid #d5dfe3; border-radius: 14px; background: #e6f1f4; object-fit: contain; }
.filme { position: relative; }
.ver { position: absolute; top: 10px; left: 10px; min-height: 44px; padding: 0 16px; border: 0; border-radius: 44px; background: #0f2a3d; color: #fff; font-weight: 700; }
.gravidade { display: inline-block; padding: 2px 10px; border-radius: 14px; background: #d5dfe3; font-size: 0.9rem; font-weight: 700; }
.gravidade.grave { background: #c92d1c; color: #fff; }
.gravidade.medio { background: #f6dfa6; }
.titulo { margin: 8px 0 2px; font-size: 1.2rem; font-weight: 800; line-height: 1.25; }
.passar { display: grid; grid-template-columns: 46px 1fr 46px; align-items: center; margin-bottom: 12px; text-align: center; }
.passar button { width: 46px; height: 46px; padding: 0; border: 2px solid #0f2a3d; border-radius: 50%; background: #fff; font-size: 1.3rem; line-height: 1; }
.linhas div { display: grid; grid-template-columns: 1fr auto; align-items: baseline; gap: 0 12px; padding: 12px 0 10px; border-bottom: 1px solid #d5dfe3; }
.linhas dd:nth-of-type(1) { font-size: 1.7rem; font-weight: 800; line-height: 1; }
.linhas dd:nth-of-type(2) { grid-column: 1 / -1; color: #4c6371; }
.fora, .voando .topo .robo { visibility: hidden; }
.voo, .mira, .luz-da-lanterna { position: fixed; z-index: 2147483001; top: 0; left: 0; pointer-events: none; will-change: transform; }
.voo .robo { cursor: pointer; pointer-events: auto; }
.voo .onda { display: none; }
.voo .corpo { animation: none; }
.luz-da-lanterna { width: 200px; height: 200px; margin-left: -100px; background: linear-gradient(#ffd24ad9, #ffd24a26); clip-path: polygon(46% 0, 54% 0, 100% 100%, 0 100%); transform-origin: 50% 0; }
.mira { overflow: hidden; border: 3px solid #ffd24a; border-radius: 14px; opacity: 0; transition: opacity 0.18s; }
.mira.acesa { opacity: 1; }
.mira i { position: absolute; inset: 0; background: linear-gradient(transparent 35%, #ffd24a80 50%, transparent 65%); transform: translateY(-60%); }
.mira.acesa i { animation: varrer 0.45s ease-in-out; }
@keyframes varrer { to { transform: translateY(60%); } }
.cena { display: grid; grid-template-columns: 132px 1fr; align-items: center; gap: 14px; height: 116px; }
.cena .titulo { margin: 0; }
.aparelho { justify-self: center; width: 126px; height: 88px; overflow: hidden; border: 5px solid #0f2a3d; border-bottom-width: 9px; border-radius: 9px; background: #d9eef2; transition: width 0.35s, height 0.35s, border-radius 0.35s; }
.aparelho.celular { width: 66px; height: 112px; border-width: 5px 4px 9px; border-radius: 14px; }
.aparelho img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 25%; }
.aparelho img:not([src]) { visibility: hidden; }
.barra { height: 18px; margin-top: 14px; overflow: hidden; border-radius: 18px; background: #d9eef2; }
.barra i { position: relative; display: block; min-width: 18px; height: 100%; border-radius: 18px; background: #1c7690; transition: width 0.6s ease-out; }
.barra i::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(100deg, transparent 30%, #ffffff59 50%, transparent 70%) 0 0 / 220px 100%; animation: brilhar 1.6s linear infinite; }
.falta { display: flex; justify-content: space-between; margin: 6px 0 16px; }
.prontos { font-weight: 700; }
.vitrine { display: grid; grid-template-columns: repeat(7, 1fr); gap: 7px; margin: 8px 0 14px; padding: 0; list-style: none; }
.vitrine li { position: relative; aspect-ratio: 1; border-radius: 9px; background: #d9eef2; transition: transform 0.3s; }
.vitrine img { display: block; width: 100%; height: 100%; border-radius: inherit; object-fit: cover; object-position: 50% 25%; opacity: 0.35; transition: opacity 0.4s; }
.vitrine .testando { box-shadow: 0 0 0 3px #ffd24a; transform: scale(1.06); }
.vitrine .visto img, .vitrine .testando img, .vitrine .certo img, .vitrine .erro img { opacity: 1; }
.vitrine .certo::after, .vitrine .erro::after { content: "✓"; position: absolute; right: -4px; bottom: -4px; display: grid; place-items: center; width: 20px; height: 20px; border: 2px solid #fff; border-radius: 50%; background: #1c7690; color: #fff; font-size: 0.7rem; font-weight: 800; line-height: 1; animation: surgir 0.35s ease-out; }
.vitrine .erro::after { content: "!"; background: #c92d1c; }
.feliz .corpo { animation: pular 0.6s ease-out 3; }
.chamar:hover .corpo { animation: pular 0.6s ease-out infinite; }
.topo .robo { cursor: pointer; }
@keyframes brilhar { to { background-position: 220px 0; } }
@keyframes surgir { from { transform: scale(0); } 70% { transform: scale(1.25); } }
@keyframes pular { 40% { transform: translateY(-14px) rotate(-6deg); } }
.aviso { margin-bottom: 14px; padding: 10px 12px 8px; background: #d9eef2; }
.aviso.ruim { background: #fbe1dc; }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
@media print { .tudo { display: none; } }
@media (max-height: 560px) { .foto { height: 150px; } }
`;

  const dinheiro = (/** @type {number} */ centavos) =>
    (centavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  const porcento = (/** @type {number} */ parte) =>
    parte.toLocaleString("pt-BR", {
      style: "percent",
      maximumFractionDigits: 1,
    });
  const contar = (
    /** @type {number} */ n,
    /** @type {string} */ um,
    /** @type {string} */ varios,
  ) => `${n} ${n === 1 ? um : varios}`;

  const GRAVIDADE = {
    grave: "Impede a compra",
    medio: "Atrapalha a compra",
    leve: "Não atrapalha a compra",
  };
  const paginaCompleta = (/** @type {string} */ lugar = "") => pasta + lugar;
  /** O caminho da página atual, sem o prefixo do exemplo publicado. */
  const caminhoAtual = () =>
    (location.pathname.slice(base.length) + location.search).replace(
      /(.)\/$/,
      "$1",
    );
  const produtoAtual = () => {
    const slug = /^\/produto\/([^/?]+)/.exec(caminhoAtual())?.[1];
    return dados?.produtos.find((p) => p.slug === slug);
  };

  function falar() {
    if (problema) return "Não consegui falar com o painel.";
    if (carregando) return "Já volto com os números.";
    if (estado.andamento) return "Estou testando a sua loja.";
    if (!dados) return "Oi! Eu sou o Navigg. Vamos conhecer a sua loja?";
    if (acabouDeTestar) {
      return dados.erros === 0
        ? "Terminei! Não achei nenhum erro."
        : `Terminei! Achei ${contar(dados.erros, "erro", "erros")}.`;
    }
    // Ele diz o nome uma vez por visita.
    const oi = tela.aberto && !tela.conhecido ? "Oi! Eu sou o Navigg. " : "";
    if (dados.graves > 0) {
      return `${oi}${contar(dados.graves, "erro está impedindo", "erros estão impedindo")} compras.`;
    }
    if (dados.parados > 0) {
      return `${oi}${contar(dados.parados, "produto está parado", "produtos estão parados")}.`;
    }
    return `${oi}Tudo navegando bem por aqui.`;
  }

  /** @param {Painel} d */
  function verResumo(d) {
    const p = produtoAtual();
    const errosDaqui = d.listaDeErros.filter(
      (e) => (p && e.produto === p.slug) || e.pagina === caminhoAtual(),
    );
    return [
      (p || errosDaqui.length > 0) && verPagina(p, errosDaqui),
      d.resolvidos.length > 0 &&
        cria(
          "p",
          { class: "aviso" },
          `${contar(d.resolvidos.length, "erro resolvido", "erros resolvidos")} desde a análise anterior.`,
        ),
      d.plano.length > 0 && verPasso(d),
      cria(
        "a",
        {
          class: "parado",
          href: paginaCompleta("#parados"),
          target: "_blank",
        },
        d.parados === 0
          ? "Nenhum produto parado"
          : cria("b", {}, dinheiro(d.valorParadoCentavos)),
        d.parados > 0 &&
          cria(
            "span",
            {},
            `parados em ${contar(d.parados, "produto", "produtos")}. `,
            cria("u", {}, "Ver quais"),
          ),
      ),
    ];
  }

  /** O erro ou o produto de que trata uma ação do plano. */
  const assuntoDe = (
    /** @type {Painel} */ d,
    /** @type {AcaoDoPainel} */ a,
  ) => ({
    erro: d.listaDeErros.find((e) => a.origem === `#erro-${e.id}`),
    produto: d.produtos.find((p) => a.origem === `#${p.slug}`),
  });

  /**
   * "Comece por aqui": uma tarefa por vez, com a imagem, o motivo e o que fazer.
   * @param {Painel} d
   */
  function verPasso(d) {
    const i = Math.min(Math.max(tela.passo, 0), d.plano.length - 1);
    const a = /** @type {AcaoDoPainel} */ (d.plano[i]);
    const { erro, produto } = assuntoDe(d, a);
    const imagem = erro
      ? pasta + erro.foto
      : produto?.foto && base + produto.foto;
    const irPara = (/** @type {number} */ passo) => {
      tela.passo = passo;
      acabouDeTestar = false;
      desenhar();
      const secao = tudo.querySelector(".tarefa");
      secao?.scrollIntoView({ block: "start" });
      foco(".tarefa .titulo");
    };
    return cria(
      "section",
      { class: "tarefa" },
      cria(
        "div",
        { class: "cabeca" },
        cria("h3", {}, i === 0 ? "Comece por aqui" : `Passo ${i + 1}`),
        i > 0 &&
          cria(
            "button",
            { class: "simples", click: () => irPara(0) },
            "Voltar ao primeiro",
          ),
      ),
      imagem &&
        cria("img", {
          class: `retrato ${erro ? "" : "produto"}`,
          src: imagem,
          alt: erro ? `Foto do erro: ${erro.descricao}` : "",
          error: (/** @type {Event} */ evento) =>
            /** @type {Element} */ (evento.target).remove(),
        }),
      cria(
        "p",
        { class: "onde" },
        a.lugar,
        erro?.gravidade === "grave" &&
          cria("span", { class: "gravidade grave" }, GRAVIDADE.grave),
      ),
      cria("p", { class: "titulo", tabindex: "-1" }, a.fazer),
      cria("p", {}, a.porque),
      botaoDoPasso(a, erro, produto),
      i + 1 < d.plano.length &&
        cria("h3", { class: "depois" }, i === 0 ? "Depois" : "Em seguida"),
      cria(
        "ol",
        { class: "passos" },
        ...d.plano
          .slice(i + 1, i + 3)
          .map((outra, j) =>
            cria(
              "li",
              {},
              cria(
                "button",
                { click: () => irPara(i + 1 + j) },
                cria("b", {}, outra.fazer),
                cria("span", { class: "suave" }, outra.lugar),
              ),
            ),
          ),
      ),
    );
  }

  /**
   * Leva até o lugar do problema. Quem já está nele vê os detalhes.
   * @param {AcaoDoPainel} a
   * @param {ErroDoPainel | undefined} erro
   * @param {ProdutoDoPainel | undefined} produto
   */
  function botaoDoPasso(a, erro, produto) {
    const classe = "botao cheio largo";
    if (erro) {
      return temPagina(erro) && erro.pagina !== caminhoAtual()
        ? cria(
            "a",
            {
              class: classe,
              href: `${base}${erro.pagina}#desencalha-erro=${erro.id}`,
            },
            "Mostrar na loja",
          )
        : cria(
            "button",
            { class: classe, click: () => irParaErro(erro.id - 1) },
            "Ver o erro",
          );
    }
    const pagina = `/produto/${produto?.slug}`;
    return produto && pagina !== caminhoAtual()
      ? cria("a", { class: classe, href: base + pagina }, "Mostrar na loja")
      : cria(
          "a",
          { class: classe, href: paginaCompleta(a.origem), target: "_blank" },
          "Ver a comparação",
        );
  }

  /** O exemplo publicado não tem a busca nem um carrinho com produtos. */
  const temPagina = (/** @type {ErroDoPainel} */ e) =>
    exemplo === undefined || /^\/(produto\/.*)?$/.test(e.pagina);

  /**
   * O que o robô sabe da página que está aberta.
   * @param {ProdutoDoPainel | undefined} p
   * @param {ErroDoPainel[]} erros
   */
  function verPagina(p, erros) {
    return cria(
      "section",
      { class: "aqui" },
      cria("h3", {}, p ? p.nome : "Nesta página"),
      p?.diagnostico
        ? cria(
            "p",
            {},
            `Parado há ${p.diasSemVender} dias, com ${dinheiro(p.valorEmEstoqueCentavos)} em estoque. ${p.diagnostico.causa}.`,
          )
        : p &&
            cria(
              "p",
              {},
              `${contar(p.vendas, "venda", "vendas")} e ${contar(p.visitas, "visita", "visitas")} em 30 dias.`,
            ),
      ...erros.map((e) =>
        cria(
          "button",
          { class: "botao largo", click: () => irParaErro(e.id - 1) },
          `Ver o erro: ${e.titulo}`,
        ),
      ),
    );
  }

  /** A foto do erro, com um botão que a troca pelo vídeo. */
  function verVideo(/** @type {ErroDoPainel} */ e) {
    const video = /** @type {HTMLVideoElement} */ (
      cria("video", {
        class: "foto",
        src: pasta + e.video,
        poster: pasta + e.foto,
        preload: "none",
        "aria-label": `Vídeo do erro: ${e.descricao}`,
      })
    );
    video.muted = true;
    const botao = cria(
      "button",
      {
        class: "ver",
        click: () => {
          botao.remove();
          video.controls = true;
          video.focus();
          void video.play();
        },
      },
      "Ver o vídeo",
    );
    return cria("div", { class: "filme" }, video, botao);
  }

  const erroDaVez = (/** @type {Painel} */ d) =>
    /** @type {ErroDoPainel} */ (
      d.listaDeErros[Math.min(Math.max(tela.erro, 0), d.erros - 1)]
    );

  /** @param {Painel} d */
  function verErros(d) {
    if (d.erros === 0) {
      return [
        cria("p", { class: "titulo" }, "Nenhum erro na loja"),
        cria(
          "p",
          {},
          `Testei ${d.paginasTestadas} páginas, no computador e no celular.`,
        ),
      ];
    }
    const e = erroDaVez(d);
    const i = d.listaDeErros.indexOf(e);
    const passar = (/** @type {number} */ quanto) =>
      irParaErro((i + quanto + d.erros) % d.erros);
    const soNoCelular = e.telas.length === 1 && e.telas[0] === "celular";
    const estaAqui = e.pagina === caminhoAtual();
    return [
      cria(
        "div",
        { class: "passar" },
        cria(
          "button",
          { "aria-label": "Erro anterior", click: () => passar(-1) },
          "←",
        ),
        cria("span", { "aria-live": "polite" }, `Erro ${i + 1} de ${d.erros}`),
        cria(
          "button",
          { "aria-label": "Próximo erro", click: () => passar(1) },
          "→",
        ),
      ),
      e.video
        ? verVideo(e)
        : cria("img", {
            class: "foto",
            src: pasta + e.foto,
            alt: `Foto do erro: ${e.descricao}`,
          }),
      cria(
        "span",
        { class: `gravidade ${e.gravidade}` },
        GRAVIDADE[e.gravidade],
      ),
      cria("p", { class: "titulo" }, `${e.titulo}: ${e.lugar}`),
      cria("p", {}, `${e.descricao}.`),
      soNoCelular && cria("p", { class: "suave" }, "Só acontece no celular."),
      e.instavel &&
        cria(
          "p",
          { class: "suave" },
          "Erro instável: às vezes acontece, às vezes não.",
        ),
      temPagina(e) &&
        !estaAqui &&
        cria(
          "a",
          {
            class: "botao largo",
            href: `${base}${e.pagina}#desencalha-erro=${e.id}`,
          },
          "Ir até o erro",
        ),
      estaAqui &&
        e.alvo &&
        !soNoCelular &&
        cria(
          "button",
          { class: "botao largo", click: () => marcar(e) },
          "Mostrar na página",
        ),
    ];
  }

  /** @param {Painel} d */
  function verNumeros({
    periodo: { atual, anterior },
    paginasTestadas,
    erros,
  }) {
    const mudanca = (/** @type {number} */ a, /** @type {number} */ b) => {
      const parte = b > 0 ? a / b - 1 : 0;
      if (Math.abs(parte) < 0.005) return "igual aos 30 dias anteriores";
      return `${porcento(Math.abs(parte))} ${parte > 0 ? "a mais" : "a menos"} que nos 30 dias anteriores`;
    };
    /** @type {[string, string | number, string][]} */
    const linhas = [
      [
        "Visitas",
        atual.visitas.toLocaleString("pt-BR"),
        mudanca(atual.visitas, anterior.visitas),
      ],
      [
        "Foram para o carrinho",
        atual.carrinhos,
        `${porcento(atual.visitas ? atual.carrinhos / atual.visitas : 0)} das visitas`,
      ],
      [
        "Vendas",
        atual.vendas,
        `${porcento(atual.carrinhos ? atual.vendas / atual.carrinhos : 0)} dos carrinhos`,
      ],
      [
        "Páginas testadas",
        paginasTestadas,
        erros === 0
          ? "nenhum erro encontrado"
          : contar(erros, "erro encontrado", "erros encontrados"),
      ],
    ];
    return [
      cria("p", { class: "suave" }, "Últimos 30 dias, na loja toda"),
      cria(
        "dl",
        { class: "linhas" },
        ...linhas.map(([nome, valor, detalhe]) =>
          cria(
            "div",
            {},
            cria("dt", {}, nome),
            cria("dd", {}, valor),
            cria("dd", {}, detalhe),
          ),
        ),
      ),
    ];
  }

  // O teste

  /** Troca a fala sem refazer a janela. */
  function dizer(/** @type {string} */ texto) {
    const fala = tudo.querySelector(".fala");
    if (fala && fala.textContent !== texto) fala.textContent = texto;
  }

  /** Quanto falta, pela velocidade até aqui. */
  function dizerQuantoFalta(
    /** @type {Andamento} */ a,
    /** @type {number} */ parte,
  ) {
    if (a.etapa === "confirmando") return "Conferindo o que falhou";
    if (parte < 0.15) return "Conhecendo a loja";
    const segundos = (a.segundos * (1 - parte)) / parte;
    if (segundos <= 5) return "Quase lá";
    return `Faltam uns ${Math.ceil(segundos / 5) * 5} segundos`;
  }

  /** De 0 a 1. Enquanto ele acha as páginas, vale a conta do último teste. */
  function medirAndamento(/** @type {Andamento} */ a) {
    const produtos = dados?.produtos.length ?? 0;
    const paginas = dados?.paginasTestadas ?? 0;
    const total = a.total ?? produtos * 3 + (paginas - produtos) * 2;
    // Só chega ao fim quando o resultado aparece.
    return total > 0 ? Math.min(a.feitos / total, 0.97) : 0;
  }

  /**
   * A janela durante o teste. Ela é criada uma vez e só muda o que mudou, para
   * as fotos não piscarem.
   */
  function criarTeste() {
    const foto = /** @type {HTMLImageElement} */ (cria("img", { alt: "" }));
    foto.addEventListener("error", () => foto.removeAttribute("src"));
    const aparelho = cria("div", { class: "aparelho" }, foto);
    const fazendo = cria("p", { class: "titulo" }, "Abrindo a loja");
    const lugar = cria("p", { class: "suave" });
    const agua = cria("i");
    const falta = cria("span");
    const parteFeita = cria("b");
    const prontos = cria("p", { class: "prontos" });
    const vitrine = (dados?.produtos ?? []).map((p) => ({
      ...p,
      item: cria(
        "li",
        { title: p.nome },
        p.foto && cria("img", { src: base + p.foto, alt: "" }),
      ),
    }));
    let trocouEm = 0;
    /** @type {Set<string>} */
    const comErro = new Set();
    let falouEm = 0;

    /** @param {Andamento} a */
    function atualizar(a) {
      const parte = medirAndamento(a);
      agua.style.width = `${parte * 100}%`;
      parteFeita.textContent = `${Math.round(parte * 100)}%`;
      falta.textContent = dizerQuantoFalta(a, parte);

      // Ele faz vários testes ao mesmo tempo. Mostra um por vez, com calma.
      if (a.agora && Date.now() - trocouEm > 1100) {
        trocouEm = Date.now();
        const { agora } = a;
        const produto = vitrine.find((p) => p.slug === agora.produto);
        fazendo.textContent = agora.fazendo;
        lugar.textContent = produto?.nome ?? "Páginas da loja";
        aparelho.classList.toggle("celular", agora.fazendo.endsWith("celular"));
        const endereco = produto?.foto ? base + produto.foto : "";
        if (!endereco) foto.removeAttribute("src");
        else if (foto.getAttribute("src") !== endereco) foto.src = endereco;
      }

      for (const { slug, nome, item } of vitrine) {
        item.className = a.produtos[slug] ?? "";
        if (a.produtos[slug] !== "erro" || comErro.has(slug)) continue;
        comErro.add(slug);
        // Ao abrir a janela no meio do teste, os antigos não são novidade.
        if (!elemento.isConnected) continue;
        falouEm = Date.now();
        dizer(`Opa! Algo estranho em ${nome}.`);
        tudo
          .querySelector(".topo .corpo")
          ?.animate(
            { translate: ["0 0", "0 -12px", "0 0", "-3px 0", "3px 0", "0 0"] },
            { duration: 650, easing: "ease-out" },
          );
      }
      if (elemento.isConnected && Date.now() - falouEm > 3000) dizer(falar());
      const testados = vitrine.filter(({ slug }) =>
        ["certo", "erro"].includes(a.produtos[slug] ?? ""),
      ).length;
      prontos.textContent = `${testados} de ${contar(vitrine.length, "produto testado", "produtos testados")}`;
    }

    const elemento = cria(
      "div",
      { class: "teste" },
      cria("div", { class: "cena" }, aparelho, cria("div", {}, fazendo, lugar)),
      cria("div", { class: "barra", "aria-hidden": "true" }, agua),
      cria("p", { class: "falta" }, falta, parteFeita),
      vitrine.length > 0 && prontos,
      vitrine.length > 0 &&
        cria(
          "ul",
          { class: "vitrine", "aria-hidden": "true" },
          ...vitrine.map((p) => p.item),
        ),
      cria(
        "p",
        { class: "suave" },
        "Nenhum pedido é criado: eu paro antes de pagar. Pode fechar esta janela, que eu continuo.",
      ),
    );
    return { elemento, atualizar };
  }

  /** @type {ReturnType<typeof criarTeste> | null} */
  let teste = null;

  // O passeio

  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  const espera = (/** @type {number} */ ms) =>
    new Promise((pronto) => setTimeout(pronto, ms));
  const limitar = (
    /** @type {number} */ valor,
    /** @type {number} */ minimo,
    /** @type {number} */ maximo,
  ) => Math.min(Math.max(valor, minimo), maximo);

  /** Vira os olhos do robô para um ponto da tela. */
  function olharPara(
    /** @type {HTMLElement} */ caixa,
    /** @type {number} */ x,
    /** @type {number} */ y,
  ) {
    const { left, top, width, height } = caixa.getBoundingClientRect();
    if (!width) return;
    const dx = x - (left + width / 2);
    const dy = y - (top + height / 2);
    const longe = Math.max(Math.hypot(dx, dy), 60);
    caixa.style.setProperty("--olhar-x", `${(dx / longe) * 5}px`);
    caixa.style.setProperty("--olhar-y", `${(dy / longe) * 3}px`);
  }

  /** Uma volta no próprio eixo, para quem clica nele. */
  const girar = (/** @type {Element | null | undefined} */ alvo) =>
    alvo?.animate([{ rotate: "0deg" }, { rotate: "360deg" }], {
      duration: 600,
      easing: "cubic-bezier(0.3, 0, 0.2, 1)",
    });

  /** A parte de um elemento que aparece na tela, e o centro dela. */
  function medir(/** @type {Element} */ e) {
    const r = e.getBoundingClientRect();
    const esquerda = Math.max(r.left, 0);
    const topo = Math.max(r.top, 0);
    const largura = Math.max(Math.min(r.right, innerWidth) - esquerda, 0);
    const altura = Math.max(Math.min(r.bottom, innerHeight) - topo, 0);
    return {
      esquerda,
      topo,
      largura,
      altura,
      x: esquerda + largura / 2,
      y: topo + altura / 2,
    };
  }

  /**
   * O que vale a pena visitar na tela: até 6 fotos, títulos e botões, um de cada
   * região, indo e voltando como quem lê. Do menu, um só basta.
   */
  function escolherParadas() {
    const visiveis = [
      ...document.querySelectorAll("h1, h2, img, input, button, a"),
    ].filter((e) => {
      const { largura, altura } = medir(e);
      const cabe = largura * altura < innerWidth * innerHeight * 0.3;
      return largura >= 40 && altura >= 20 && cabe && e.checkVisibility();
    });
    const doMenu = (/** @type {Element} */ e) => e.closest("header") !== null;
    const alcance = Math.hypot(innerWidth, innerHeight) * 0.3;
    /** @type {Element[]} */
    const paradas = [];
    for (const [parteX, parteY] of /** @type {const} */ ([
      [0.75, 0.05],
      [0.55, 0.25],
      [0.15, 0.35],
      [0.6, 0.55],
      [0.12, 0.92],
      [0.6, 0.92],
    ])) {
      const [perto] = visiveis
        .filter(
          (e) =>
            !(doMenu(e) && paradas.some(doMenu)) &&
            !paradas.some((p) => p.contains(e) || e.contains(p)),
        )
        .map((e) => {
          const { x, y } = medir(e);
          const dx = x - innerWidth * parteX;
          const dy = y - innerHeight * parteY;
          return { e, distancia: Math.hypot(dx, dy) };
        })
        .filter(({ distancia }) => distancia < alcance)
        .sort((a, b) => a.distancia - b.distancia);
      if (perto) paradas.push(perto.e);
    }
    return paradas;
  }

  /**
   * O robô sai da janela, visita partes da página com a lanterna e volta. O teste
   * já começou: o passeio só mostra o que ele está fazendo.
   *
   * O movimento é o de uma mola: ele ganha velocidade, freia ao chegar e se
   * inclina nas curvas. Os lugares são medidos a cada quadro, então rolar a
   * página no meio do passeio não o deixa perdido.
   */
  async function passear() {
    const casinha = () => tudo.querySelector(".topo .robo");
    const janela = tudo.querySelector(".janela");
    const saida = casinha()?.getBoundingClientRect();
    if (semMovimento.matches || !janela || !saida) return;

    const luz = cria("i", { class: "luz-da-lanterna" });
    const boneco = robo();
    const voo = cria("div", { class: "voo testando" }, boneco);
    const mira = cria("div", { class: "mira" }, cria("i"));
    sombra.append(luz, mira, voo);
    tudo.classList.add("voando");
    voo.style.width = `${saida.width}px`;

    const centro = (/** @type {DOMRect} */ r) => ({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
    });
    /** A janela se recolhe para dentro do robô, e depois sai dele. */
    const recorte = (/** @type {string} */ raio) => {
      const de = janela.getBoundingClientRect();
      return `circle(${raio} at ${saida.x - de.x + saida.width / 2}px ${saida.y - de.y + saida.height / 2}px)`;
    };
    const recolher = janela.animate(
      { clipPath: [recorte("150%"), recorte("0%")] },
      { duration: 320, easing: "cubic-bezier(0.5, 0, 0.8, 0.4)" },
    );
    void recolher.finished
      .catch(() => {})
      .then(() => tudo.classList.add("fora"));

    let { x, y } = centro(saida);
    let vx = 0;
    let vy = 0;
    let inclinacao = 0;
    let brilho = 0;
    let voltando = false;
    const paradas = escolherParadas();
    let chegouEm = 0;
    let partiuEm = performance.now();
    boneco.addEventListener("pointerdown", () => {
      // Um clique nele é um pedido para voltar logo.
      girar(boneco);
      voltando = true;
    });

    await new Promise((fim) => {
      let antes = performance.now();
      const quadro = (/** @type {number} */ agora) => {
        const parada = voltando ? undefined : paradas[0];
        const r = parada && medir(parada);
        const casa = casinha()?.getBoundingClientRect() ?? saida;
        const alvo = r ?? centro(casa);
        // Ele para um pouco acima do que está olhando. Se não couber, embaixo.
        const acima = alvo.y - Math.min((r?.altura ?? 0) / 2, 60) - 80;
        const destinoX = r ? limitar(alvo.x, 50, innerWidth - 50) : alvo.x;
        const destinoY = r
          ? acima > 50
            ? acima
            : alvo.y + r.altura / 2 + 100
          : alvo.y;

        // Passos curtos e iguais, para a mola não depender da tela.
        const passou = Math.min((agora - antes) / 1000, 0.05);
        antes = agora;
        const passos = Math.max(1, Math.ceil(passou / 0.008));
        for (let i = 0; i < passos; i++) {
          const dt = passou / passos;
          vx += ((destinoX - x) * 60 - vx * 12.5) * dt;
          vy += ((destinoY - y) * 60 - vy * 12.5) * dt;
          x += vx * dt;
          y += vy * dt;
        }
        const suave = 1 - Math.exp(-passou * 10);
        inclinacao += (limitar(vx / 45, -24, 24) - inclinacao) * suave;
        const flutuar = r ? Math.sin(agora / 260) * 4 : 0;
        // Esticado quando corre, redondo quando para.
        const estica = Math.min(Math.hypot(vx, vy) / 9000, 0.12);
        voo.style.transform = `translate(${x}px, ${y + flutuar}px) translate(-50%, -50%) rotate(${inclinacao}deg) scale(${1 - estica / 2}, ${1 + estica})`;
        olharPara(boneco, alvo.x, alvo.y);

        const falta = Math.hypot(destinoX - x, destinoY - y);
        const perto = r !== undefined && falta < 60;
        brilho += ((r ? (perto ? 1 : 0.35) : 0) - brilho) * suave;
        const lado = alvo.y < y ? -0.3 : 0.3;
        const pe = y + flutuar + saida.height * lado;
        const alcance = Math.hypot(alvo.x - x, alvo.y - pe) + 50;
        const giro = Math.atan2(x - alvo.x, alvo.y - pe);
        luz.style.opacity = String(brilho);
        luz.style.transform = `translate(${x}px, ${pe}px) rotate(${giro}rad) scaleY(${alcance / 200})`;

        mira.classList.toggle("acesa", perto);
        if (r) {
          mira.style.transform = `translate(${r.esquerda - 6}px, ${r.topo - 6}px)`;
          mira.style.width = `${r.largura + 12}px`;
          mira.style.height = `${r.altura + 12}px`;
        }

        if (perto && !chegouEm) chegouEm = agora;
        const viu = chegouEm > 0 && agora - chegouEm > 260;
        // Se algo sair do alcance, ele não insiste.
        if (r && (viu || agora - partiuEm > 1400)) {
          paradas.shift();
          chegouEm = 0;
          partiuEm = agora;
        }
        const emCasa = !r && falta < 3 && Math.hypot(vx, vy) < 60;
        if (emCasa || (!r && agora - partiuEm > 2500)) fim(undefined);
        else requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
      // Em uma aba escondida os quadros param, e o robô não pode sumir.
      void espera(12_000).then(fim);
    });

    for (const parte of [voo, luz, mira]) parte.remove();
    tudo.classList.remove("fora", "voando");
    // A janela pode ter sido refeita durante o passeio.
    tudo
      .querySelector(".janela")
      ?.animate(
        { clipPath: [recorte("38px"), recorte("150%")] },
        { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
    foco(".fechar");
  }

  function verMeio() {
    if (problema) {
      return [
        cria("p", { class: "aviso ruim" }, problema),
        cria(
          "button",
          { class: "botao largo", click: () => atualizar() },
          "Tentar de novo",
        ),
      ];
    }
    if (carregando) return [cria("p", { class: "suave" }, "Carregando.")];
    if (estado.andamento) {
      teste = criarTeste();
      teste.atualizar(estado.andamento);
      return [teste.elemento];
    }
    const falha =
      estado.falha &&
      cria(
        "p",
        { class: "aviso ruim" },
        `O último teste não terminou. ${estado.falha}`,
      );
    if (!dados) {
      return [
        falha,
        cria("p", { class: "titulo" }, "Vamos começar?"),
        cria(
          "p",
          {},
          "Eu navego como um cliente, no computador e no celular, e comparo os produtos parados com os que vendem. Leva menos de um minuto.",
        ),
      ];
    }
    const ver = { resumo: verResumo, erros: verErros, numeros: verNumeros };
    return [falha, ...ver[tela.aba](dados)];
  }

  // Os produtos

  const ESTILOS_DO_PRODUTO = `
:host { all: initial; position: absolute; z-index: 1; }
* { box-sizing: border-box; min-width: 0; }
button, a { color: inherit; font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #c92d1c; outline-offset: 2px; }
p, h2, h3, ul, dl, dd, figure { margin: 0; padding: 0; }
ul { list-style: none; }
svg { display: block; }
.espiar { position: relative; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: #ffffffb3; transition: background 0.2s, scale 0.2s; }
/* O desenho é pequeno, mas o dedo tem 44px para acertar. */
.espiar::before { content: ""; position: absolute; inset: -7px; }
.espiar svg { width: 19px; overflow: visible; filter: grayscale(1); opacity: 0.5; transition: filter 0.2s, opacity 0.2s; }
.espiar .onda { display: none; }
.espiar:hover, .espiar:focus-visible, .espiar.aberto { background: #fff; scale: 1.08; }
.espiar:hover svg, .espiar:focus-visible svg, .espiar.aberto svg { filter: none; opacity: 1; }
.espiar.alerta::after { content: ""; position: absolute; top: -1px; right: -1px; width: 10px; height: 10px; border: 2px solid #fff; border-radius: 50%; background: #c92d1c; }
.ficha { position: absolute; inset: auto; width: min(304px, calc(100vw - 1.5rem)); max-height: calc(100dvh - 1.5rem); margin: 0; padding: 14px 16px 16px; border: 0; border-radius: 20px; overflow: auto; overscroll-behavior: contain; background: #fff; color: #0f2a3d; font: 16px/1.4 Figtree, "Segoe UI", sans-serif; text-align: left; box-shadow: 0 14px 40px #0f2a3d59; }
.ficha::backdrop { background: #0f2a3d00; transition: background 0.3s; }
.topo { display: flex; align-items: center; gap: 12px; }
.topo img { width: 52px; height: 64px; border-radius: 10px; object-fit: cover; }
.topo h2 { flex: 1; font-size: 1rem; font-weight: 600; color: #4c6371; line-height: 1.25; }
.topo h2:focus { outline: none; }
.fechar { flex: none; width: 44px; height: 44px; margin: -6px -10px -6px 0; padding: 0; border: 0; background: none; font-size: 1.5rem; line-height: 1; }
.conclusao { margin-top: 2px; font-size: 1.25rem; font-weight: 800; line-height: 1.2; }
.conclusao + p { margin-top: 4px; }
.suave { color: #4c6371; }
.numeros { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0; padding: 12px 0; border: solid #d5dfe3; border-width: 1px 0; }
.numeros::before { content: "Últimos 30 dias"; grid-column: 1 / -1; color: #4c6371; font-size: 0.9rem; }
.numeros div { display: flex; flex-direction: column; }
.numeros dt { order: 1; font-size: 0.9rem; }
.numeros dd { font-size: 1.6rem; font-weight: 800; line-height: 1.1; }
.numeros dd + dd { order: 2; color: #4c6371; font-size: 0.85rem; font-weight: 400; line-height: 1.4; }
.botao { display: grid; place-items: center; width: 100%; min-height: 44px; padding: 6px 16px; border: 2px solid #0f2a3d; border-radius: 44px; background: #fff; font-weight: 700; line-height: 1.15; text-align: center; text-decoration: none; }
.botao.cheio { background: #0f2a3d; color: #fff; }
.botao:hover { background: #d9eef2; }
.botao.cheio:hover { border-color: #1c7690; background: #1c7690; }
.grande { position: fixed; inset: 0; width: min(800px, calc(100vw - 1.5rem)); height: fit-content; margin: auto; padding: 22px 26px 26px; }
.grande::backdrop { background: #0f2a3d80; }
.grande .topo h2 { font-size: 1.15rem; }
.colunas { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 36px; margin-top: 14px; }
.grande .conclusao { font-size: 1.6rem; }
.grande .numeros { margin: 0 0 16px; padding-top: 2px; border-top: 0; }
.grande .numeros dd:first-of-type { font-size: 2rem; }
h3 { margin: 18px 0 4px; font-size: 1rem; font-weight: 800; }
.prova { display: block; width: 100%; height: 150px; margin: 12px 0 0; border-radius: 12px; background: #e6f1f4; object-fit: cover; object-position: bottom; }
.outro { margin-top: 18px; padding-top: 14px; border-top: 1px solid #d5dfe3; }
.fazer li + li { margin-top: 8px; }
.fazer b { display: block; }
.fazer + .botao, p + .botao { margin-top: 12px; }
figure + figure { margin-top: 18px; }
figcaption { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
figcaption b { font-weight: 800; }
.semanas { display: flex; gap: 4px; height: 76px; border-bottom: 1px solid #b9c8ce; }
.semanas span { flex: 1; display: flex; align-items: flex-end; justify-content: center; }
.semanas i { width: 100%; max-width: 24px; min-height: 1px; border-radius: 4px 4px 0 0; background: #1c7690; }
.semanas:hover span:not(:hover) i { opacity: 0.45; }
.pontas { display: flex; justify-content: space-between; margin-top: 4px; font-size: 0.85rem; }
table { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
th, td { padding: 6px 0; border-bottom: 1px solid #d5dfe3; font-weight: 400; text-align: left; }
td, thead th + th { padding-left: 10px; text-align: right; }
thead th { color: #4c6371; font-size: 0.85rem; }
.pesa > * { font-weight: 800; }
.acoes { position: sticky; bottom: -26px; display: flex; gap: 10px; margin: 8px -26px -26px; padding: 14px 26px 20px; background: #fff; }
@media (max-width: 640px) { .grande { padding: 16px 18px 18px; } .colunas { grid-template-columns: 1fr; } .acoes { bottom: -18px; margin: 8px -18px -18px; padding: 12px 18px 16px; } }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
@media print { .espiar { display: none; } }
`;

  const errosDe = (/** @type {ProdutoDoPainel} */ p) =>
    dados?.listaDeErros.filter((e) => e.produto === p.slug) ?? [];

  const dizerParado = (/** @type {ProdutoDoPainel} */ p) =>
    `${dinheiro(p.valorEmEstoqueCentavos)} parados há ${contar(p.diasSemVender, "dia", "dias")}.`;

  /**
   * O mais urgente sobre o produto, em uma linha, e o motivo.
   * @param {ProdutoDoPainel} p
   * @returns {[string, string]}
   */
  function concluir(p) {
    const [pior] = errosDe(p);
    if (pior && (pior.gravidade === "grave" || !p.diagnostico)) {
      return [pior.titulo, `${pior.descricao}.`];
    }
    if (p.diagnostico) {
      return [p.diagnostico.causa, dizerParado(p)];
    }
    if (p.situacao === "esgotado") {
      return ["Esgotado", "Não tem o que vender até chegar mais."];
    }
    if (p.situacao === "de-olho") {
      return ["Cedo para concluir", "Está há pouco tempo no estoque."];
    }
    return ["Vendendo", "Não achei nenhum erro nele."];
  }

  /** @param {ProdutoDoPainel} p */
  function verNumerosDoProduto(p) {
    /** @type {[string, number, number | undefined][]} */
    const linhas = [
      ["Visitas", p.visitas, p.antes?.visitas],
      ["Carrinhos", p.carrinhos, p.antes?.carrinhos],
      ["Vendas", p.vendas, p.antes?.vendas],
    ];
    return cria(
      "dl",
      { class: "numeros", "aria-label": "Últimos 30 dias" },
      ...linhas.map(([nome, agora, antes]) =>
        cria(
          "div",
          {},
          cria("dt", {}, nome),
          cria("dd", {}, agora),
          antes !== undefined && cria("dd", {}, `antes: ${antes}`),
        ),
      ),
    );
  }

  /**
   * Uma coluna por semana. Passar por cima de uma troca o número do título.
   * @param {string} nome
   * @param {"visitas" | "vendas"} qual
   * @param {ProdutoDoPainel["semanas"]} semanas
   */
  function verSemanas(nome, qual, semanas) {
    const dia = (/** @type {string} */ inicio) =>
      new Date(inicio).toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      });
    const maior = Math.max(...semanas.map((s) => s[qual]), 1);
    const ultima = semanas.at(-1);
    const leitura = cria("span", { class: "suave" });
    const ler = (/** @type {typeof ultima} */ s) => {
      if (!s) return;
      leitura.textContent =
        s === ultima
          ? `${s[qual]} na última semana`
          : `${s[qual]} na semana de ${dia(s.inicio)}`;
    };
    ler(ultima);
    return cria(
      "figure",
      {},
      cria("figcaption", {}, cria("b", {}, nome), leitura),
      cria(
        "div",
        {
          class: "semanas",
          role: "img",
          "aria-label": `${nome}: ${semanas.map((s) => `${s[qual]} na semana de ${dia(s.inicio)}`).join(", ")}`,
          pointerleave: () => ler(ultima),
        },
        ...semanas.map((s) =>
          cria(
            "span",
            { pointerenter: () => ler(s) },
            cria("i", { style: `height: ${(s[qual] / maior) * 100}%` }),
          ),
        ),
      ),
      cria(
        "p",
        { class: "pontas suave", "aria-hidden": "true" },
        cria("span", {}, dia(semanas[0]?.inicio ?? "")),
        cria("span", {}, "última semana"),
      ),
    );
  }

  /** @param {ProdutoDoPainel} p */
  function verComparacao({ diagnostico }) {
    if (!diagnostico?.comparacao.length) return null;
    return cria(
      "section",
      {},
      cria("h3", {}, "Comparado com os parecidos que vendem"),
      cria(
        "table",
        {},
        cria(
          "thead",
          {},
          cria(
            "tr",
            {},
            cria("th", { scope: "col" }, "Em 30 dias"),
            cria("th", { scope: "col" }, "Este"),
            cria("th", { scope: "col" }, "Parecidos"),
          ),
        ),
        cria(
          "tbody",
          {},
          ...diagnostico.comparacao.map((c) =>
            cria(
              "tr",
              { class: c.destaque && "pesa" },
              cria("th", { scope: "row" }, c.nome),
              cria("td", {}, c.textoDele),
              cria("td", {}, c.textoDeles),
            ),
          ),
        ),
      ),
    );
  }

  /** O que há de errado e o que fazer, do mais urgente ao que pode esperar. */
  function verProblemas(
    /** @type {ProdutoDoPainel} */ p,
    /** @type {() => void} */ fechar,
  ) {
    const acoesDe = (/** @type {string} */ origem) =>
      cria(
        "ul",
        { class: "fazer" },
        ...(dados?.plano ?? [])
          .filter((a) => a.origem === origem)
          .map((a) =>
            cria(
              "li",
              {},
              cria("b", {}, a.fazer),
              origem === `#${p.slug}` && a.porque,
            ),
          ),
      );
    const erros = errosDe(p).map((e) => ({
      titulo: e.titulo,
      grave: e.gravidade === "grave",
      partes: [
        cria("p", {}, `${e.descricao}.`),
        cria("img", { class: "prova", src: pasta + e.foto, alt: "" }),
        cria("h3", {}, "O que fazer"),
        acoesDe(`#erro-${e.id}`),
        !estado.andamento &&
          cria(
            "button",
            {
              class: "botao",
              click: () => {
                fechar();
                tela.aberto = true;
                irParaErro(e.id - 1);
              },
            },
            e.video ? "Ver o vídeo do erro" : "Ver o erro",
          ),
      ],
    }));
    const d = p.diagnostico;
    const parado = d && {
      titulo: d.causa,
      grave: false,
      partes: [
        cria("p", {}, dizerParado(p)),
        cria("h3", {}, "O que acontece"),
        cria("p", {}, d.explicacao),
        cria("h3", {}, "O que fazer"),
        acoesDe(`#${p.slug}`),
      ],
    };
    const problemas = [
      ...erros.filter((e) => e.grave),
      ...(parado ? [parado] : []),
      ...erros.filter((e) => !e.grave),
    ];
    if (problemas.length === 0) {
      const [titulo, motivo] = concluir(p);
      problemas.push({ titulo, grave: false, partes: [cria("p", {}, motivo)] });
    }
    return problemas.map(({ titulo, partes }, i) =>
      cria(
        "section",
        { class: i > 0 && "outro" },
        cria("p", { class: "conclusao" }, titulo),
        ...partes,
      ),
    );
  }

  /** @param {ProdutoDoPainel} p */
  function verEstoque(p) {
    const vendeu =
      p.diasSemVender === 0
        ? "A última venda foi hoje."
        : p.vendas > 0
          ? `A última venda foi há ${contar(p.diasSemVender, "dia", "dias")}.`
          : `Sem vender há ${contar(p.diasSemVender, "dia", "dias")}.`;
    return cria(
      "section",
      {},
      cria("h3", {}, "Estoque"),
      cria(
        "p",
        {},
        p.estoque === 0
          ? "Nenhuma unidade. "
          : `${contar(p.estoque, "unidade", "unidades")}, que custaram ${dinheiro(p.valorEmEstoqueCentavos)}. `,
        vendeu,
      ),
    );
  }

  /**
   * O botão do robô em uma foto. Ele abre uma ficha pequena, que pode crescer.
   * @param {string} slug
   */
  function criarBotaoDoProduto(slug) {
    const elemento = document.createElement("desencalha-produto");
    elemento.dataset.slug = slug;
    const raiz = elemento.attachShadow({ mode: "open" });
    const ficha = cria("div", {
      class: "ficha",
      popover: "auto",
      role: "dialog",
    });
    const botao = /** @type {HTMLButtonElement} */ (
      cria("button", { class: "espiar", type: "button" })
    );
    botao.innerHTML = ROBO;
    botao.popoverTargetElement = ficha;
    raiz.append(cria("style", {}, ESTILOS_DO_PRODUTO), botao, ficha);
    const produto = () => dados?.produtos.find((p) => p.slug === slug);
    const fechar = () => ficha.hidePopover();

    function atualizar() {
      const p = produto();
      if (!p) return;
      const precisa =
        p.diagnostico !== null ||
        errosDe(p).some((e) => e.gravidade === "grave");
      botao.classList.toggle("alerta", precisa);
      botao.setAttribute(
        "aria-label",
        `Ver os números de ${p.nome}${precisa ? ". Precisa de você" : ""}`,
      );
    }

    function montar(/** @type {boolean} */ grande) {
      const p = produto();
      if (!p) return;
      const [titulo, motivo] = concluir(p);
      const problemas = errosDe(p).length + (p.diagnostico ? 1 : 0);
      ficha.classList.toggle("grande", grande);
      ficha.setAttribute("aria-label", `Números de ${p.nome}`);
      const semanas = p.semanas ?? [];
      ficha.replaceChildren(
        cria(
          "header",
          { class: "topo" },
          grande && p.foto && cria("img", { src: base + p.foto, alt: "" }),
          cria("h2", { tabindex: "-1" }, p.nome),
          cria(
            "button",
            { class: "fechar", "aria-label": "Fechar", click: fechar },
            "×",
          ),
        ),
        ...(grande
          ? [
              cria(
                "div",
                { class: "colunas" },
                cria("div", {}, ...verProblemas(p, fechar), verEstoque(p)),
                cria(
                  "div",
                  {},
                  verNumerosDoProduto(p),
                  semanas.length > 1 &&
                    verSemanas("Visitas por semana", "visitas", semanas),
                  semanas.length > 1 &&
                    verSemanas("Vendas por semana", "vendas", semanas),
                  verComparacao(p),
                ),
              ),
              cria(
                "div",
                { class: "acoes" },
                cria(
                  "button",
                  { class: "botao", click: () => mudarTamanho(false) },
                  "Diminuir",
                ),
                cria(
                  "a",
                  {
                    class: "botao cheio",
                    href: paginaCompleta(`#${p.slug}`),
                    target: "_blank",
                  },
                  "Abrir no painel",
                ),
              ),
            ]
          : [
              cria("p", { class: "conclusao" }, titulo),
              cria("p", {}, motivo),
              ...(problemas > 1
                ? [
                    cria(
                      "p",
                      { class: "suave" },
                      `E mais ${contar(problemas - 1, "problema", "problemas")}.`,
                    ),
                  ]
                : []),
              verNumerosDoProduto(p),
              cria(
                "button",
                { class: "botao cheio", click: () => mudarTamanho(true) },
                "Expandir",
              ),
            ]),
      );
      ficha.scrollTop = 0;
    }

    /** Acima do botão. Se não couber, abaixo, e sempre dentro da tela. */
    function posicionar() {
      if (ficha.classList.contains("grande")) {
        ficha.style.removeProperty("left");
        ficha.style.removeProperty("top");
        return;
      }
      const b = botao.getBoundingClientRect();
      const { offsetWidth: largura, offsetHeight: altura } = ficha;
      const larguraDaTela = document.documentElement.clientWidth;
      const acima = b.top - altura - 8;
      const y = acima >= 12 ? acima : b.bottom + 8;
      const x = limitar(b.left, 12, Math.max(larguraDaTela - largura - 12, 12));
      ficha.style.left = `${x + scrollX}px`;
      ficha.style.top = `${limitar(y, 12, Math.max(innerHeight - altura - 12, 12)) + scrollY}px`;
    }

    /** A mesma ficha cresce de onde está até o meio da tela, ou volta. */
    function mudarTamanho(/** @type {boolean} */ grande) {
      const de = ficha.getBoundingClientRect();
      montar(grande);
      posicionar();
      const para = ficha.getBoundingClientRect();
      if (!semMovimento.matches) {
        ficha.animate(
          {
            transformOrigin: ["0 0", "0 0"],
            transform: [
              `translate(${de.x - para.x}px, ${de.y - para.y}px) scale(${de.width / para.width})`,
              "none",
            ],
          },
          { duration: 380, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        );
      }
      ficha.querySelector("h2")?.focus({ preventScroll: true });
    }

    ficha.addEventListener("beforetoggle", (evento) => {
      const abrindo = /** @type {ToggleEvent} */ (evento).newState === "open";
      botao.classList.toggle("aberto", abrindo);
      if (abrindo) montar(false);
      // Quem fecha pelo teclado continua de onde estava.
      else if (ficha.contains(raiz.activeElement)) {
        botao.focus({ preventScroll: true });
      }
    });
    ficha.addEventListener("toggle", (evento) => {
      if (/** @type {ToggleEvent} */ (evento).newState !== "open") return;
      posicionar();
      if (semMovimento.matches) return;
      ficha.animate(
        { opacity: [0, 1], translate: ["0 10px", "0 0"] },
        { duration: 180, easing: "ease-out" },
      );
    });
    return { elemento, atualizar };
  }

  /** @type {Map<Element, ReturnType<typeof criarBotaoDoProduto>>} */
  const botoesDosProdutos = new Map();

  /** Mantém o botão no canto da foto quando ela muda de tamanho. */
  const medidas = new ResizeObserver((fotos) => {
    for (const { target } of fotos) encostarNaFoto(target);
  });
  /** @type {WeakMap<Element, HTMLElement>} */
  const botaoDaFoto = new WeakMap();
  function encostarNaFoto(/** @type {Element} */ foto) {
    const elemento = botaoDaFoto.get(foto);
    const lugar = elemento?.parentElement;
    if (!lugar) return;
    // Sem getBoundingClientRect: a foto pode estar no meio de uma animação.
    let x = 0;
    let y = 0;
    /** @type {Element | null} */
    let parte = foto;
    while (parte instanceof HTMLElement && parte !== lugar) {
      x += parte.offsetLeft;
      y += parte.offsetTop;
      parte = parte.offsetParent;
    }
    const altura = /** @type {HTMLElement} */ (foto).offsetHeight;
    elemento.style.left = `${x + 8}px`;
    elemento.style.top = `${y + altura - 30 - 8}px`;
  }

  /** As fotos dos produtos na página: as dos links e a grande, da página dele. */
  function acharFotos() {
    /** @type {Map<HTMLElement, {slug: string, foto: HTMLElement}>} */
    const lugares = new Map();
    const juntar = (
      /** @type {Element | null | undefined} */ foto,
      /** @type {Element | null | undefined} */ lugar,
      /** @type {string | undefined} */ slug,
    ) => {
      if (!(foto instanceof HTMLElement) || !(lugar instanceof HTMLElement))
        return;
      if (!slug || !dados?.produtos.some((p) => p.slug === slug)) return;
      lugares.set(lugar, { slug, foto });
    };
    for (const link of document.querySelectorAll('a[href*="/produto/"]')) {
      const slug = /\/produto\/([^/?#]+)/.exec(
        link.getAttribute("href") ?? "",
      )?.[1];
      juntar(link.querySelector("img"), link.parentElement, slug);
    }
    const grande = [...document.querySelectorAll("main img")].find(
      (foto) => !foto.closest("a, button"),
    );
    if (grande instanceof HTMLElement) {
      juntar(grande, grande.offsetParent, produtoAtual()?.slug);
    }
    return lugares;
  }

  /** Põe um botão em cada foto de produto, e tira os que ficaram sem foto. */
  function marcarProdutos() {
    const lugares = acharFotos();
    for (const [lugar, { elemento }] of botoesDosProdutos) {
      const certo = lugares.get(/** @type {HTMLElement} */ (lugar));
      if (certo?.slug === elemento.dataset.slug && elemento.isConnected)
        continue;
      elemento.remove();
      botoesDosProdutos.delete(lugar);
    }
    for (const [lugar, { slug, foto }] of lugares) {
      let botao = botoesDosProdutos.get(lugar);
      if (!botao) {
        botao = criarBotaoDoProduto(slug);
        botoesDosProdutos.set(lugar, botao);
        if (getComputedStyle(lugar).position === "static") {
          lugar.style.position = "relative";
        }
        lugar.append(botao.elemento);
      }
      botao.atualizar();
      if (botaoDaFoto.get(foto) !== botao.elemento) {
        botaoDaFoto.set(foto, botao.elemento);
        medidas.observe(foto);
      }
    }
  }

  /** A loja troca partes da página sozinha, como ao ordenar uma lista. */
  function vigiarProdutos() {
    let marcado = false;
    new MutationObserver(() => {
      if (marcado) return;
      marcado = true;
      requestAnimationFrame(() => {
        marcado = false;
        marcarProdutos();
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  // Montagem

  const casa = document.createElement("desencalha-robo");
  const sombra = casa.attachShadow({ mode: "open" });
  const estilo = cria("style", {}, ESTILOS);
  const tudo = cria("div", { class: "tudo" });
  sombra.append(estilo, tudo);
  // Dentro do shadow DOM, @font-face não funciona. A fonte entra pela página.
  const fonte = new FontFace("Figtree", `url(${painel}fonte.woff2)`, {
    weight: "300 900",
  });
  document.fonts.add(fonte);

  function desenhar() {
    try {
      sessionStorage.setItem(ONDE_PAROU, JSON.stringify(tela));
    } catch {
      // Só não lembra onde parou.
    }
    const testando = estado.andamento !== null;
    tudo.classList.toggle("testando", testando);
    tudo.classList.toggle("feliz", acabouDeTestar);
    if (testando && !problema && teste?.elemento.isConnected) {
      if (tela.aberto && estado.andamento) {
        teste.atualizar(estado.andamento);
        return;
      }
    }
    teste = null;
    const aEnviar =
      dados && dados.erros > 0 && !testando && tela.aba === "erros"
        ? erroDaVez(dados)
        : null;
    if (!tela.aberto) {
      tudo.replaceChildren(
        cria(
          "button",
          {
            class: "chamar",
            "aria-label": `Abrir o robô. ${falar()}`,
            click: () => abrir(true),
          },
          robo(),
          estado.andamento
            ? cria(
                "span",
                { class: "numero" },
                `${Math.round(medirAndamento(estado.andamento) * 100)}%`,
              )
            : !!dados?.graves &&
                cria("span", { class: "numero" }, dados.graves),
        ),
      );
      return;
    }

    const rolagem = tudo.querySelector(".meio")?.scrollTop ?? 0;
    const mostrarAbas = dados && !testando && !problema;
    /** @type {[Aba, string][]} */
    const abas = [
      ["resumo", "Resumo"],
      ["erros", `Erros${dados ? ` (${dados.erros})` : ""}`],
      ["numeros", "Números"],
    ];
    const meio = cria(
      "div",
      { class: "meio", ...(mostrarAbas && { role: "tabpanel" }) },
      ...verMeio(),
    );
    tudo.replaceChildren(
      cria(
        "section",
        { class: "janela", "aria-label": "Navigg, o robô da loja" },
        cria(
          "header",
          { class: "topo" },
          robo(),
          cria("p", { class: "fala", role: "status" }, falar()),
          cria(
            "button",
            {
              class: "fechar",
              "aria-label": "Fechar o robô",
              click: () => abrir(false),
            },
            "×",
          ),
        ),
        mostrarAbas &&
          cria(
            "div",
            { class: "abas", role: "tablist" },
            ...abas.map(([aba, nome]) =>
              cria(
                "button",
                {
                  role: "tab",
                  "data-aba": aba,
                  "aria-selected": aba === tela.aba,
                  click: () => mostrar({ aba }),
                },
                nome,
              ),
            ),
          ),
        meio,
        !problema &&
          !carregando &&
          cria(
            "footer",
            { class: "pe" },
            // No pé, ele fica à vista sem precisar rolar a janela.
            aEnviar &&
              cria(
                "a",
                {
                  class: "botao cheio",
                  href: `${pasta}#nav-${aEnviar.id}`,
                  target: "_blank",
                },
                "Enviar para o desenvolvimento",
              ),
            cria(
              "button",
              {
                class: dados || testando ? "botao" : "botao cheio",
                disabled: testando || exemplo !== undefined ? "" : false,
                click: testar,
              },
              exemplo !== undefined
                ? "Teste só no projeto"
                : testando
                  ? "Testando"
                  : "Testar a loja",
            ),
            dados &&
              cria(
                "a",
                {
                  class: aEnviar ? "botao" : "botao cheio",
                  href: pasta,
                  target: "_blank",
                },
                "Abrir o painel",
              ),
          ),
      ),
    );
    meio.scrollTop = rolagem;
  }

  const foco = (/** @type {string} */ seletor) =>
    /** @type {HTMLElement | null} */ (tudo.querySelector(seletor))?.focus();

  function abrir(/** @type {boolean} */ aberto) {
    if (!aberto) tela.conhecido = true;
    tela.aberto = aberto;
    desenhar();
    foco(aberto ? ".fechar" : ".chamar");
  }

  function mostrar(/** @type {Partial<typeof tela>} */ nova) {
    tela = { ...tela, ...nova, conhecido: true };
    acabouDeTestar = false;
    desenhar();
    const meio = tudo.querySelector(".meio");
    if (meio) meio.scrollTop = 0;
    foco(`[data-aba=${tela.aba}]`);
  }

  const irParaErro = (/** @type {number} */ erro) =>
    mostrar({ aba: "erros", erro });

  tudo.addEventListener("pointerdown", ({ target }) => {
    if (target instanceof Element) girar(target.closest(".topo .robo"));
  });
  // Ele acompanha o mouse com os olhos.
  addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      const caixa = tudo.querySelector(".robo");
      if (semMovimento.matches || !(caixa instanceof HTMLElement)) return;
      olharPara(caixa, clientX, clientY);
    },
    { passive: true },
  );

  tudo.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && tela.aberto) abrir(false);
  });

  /** Contorna o problema na página da loja. */
  function marcar(/** @type {ErroDoPainel} */ e) {
    const alvo = e.alvo && document.querySelector(e.alvo);
    if (!(alvo instanceof HTMLElement) || !alvo.checkVisibility()) return;
    alvo.scrollIntoView({ block: "center", behavior: "smooth" });
    alvo.animate(
      [
        { outline: "4px solid #c92d1c", outlineOffset: "4px" },
        { outline: "4px solid #c92d1c", outlineOffset: "10px" },
      ],
      { duration: 500, iterations: 8, direction: "alternate" },
    );
  }

  // Conversa com o servidor

  async function pedir(/** @type {string} */ caminho, metodo = "GET") {
    const resposta = await fetch(`${painel}api/${caminho}`, {
      method: metodo,
      headers: { Authorization: `Bearer ${chave}` },
    });
    if (resposta.status === 401) {
      throw new Error(`A chave mudou. Abra a loja de novo por ${painel}abrir`);
    }
    return resposta;
  }

  async function atualizar() {
    const testava = estado.andamento !== null;
    try {
      if (exemplo !== undefined) {
        pasta = new URL(exemplo, painel).href;
        dados = await (await fetch(`${pasta}painel.json`)).json();
      } else {
        estado = await (await pedir("estado")).json();
        const nova = estado.ultima && new URL(estado.ultima, painel).href;
        if (nova && nova !== tentada) {
          tentada = nova;
          const resposta = await fetch(`${nova}painel.json`);
          // Uma análise antiga, de antes do painel, não tem este arquivo.
          if (resposta.ok) {
            dados = await resposta.json();
            pasta = nova;
          }
        }
      }
      problema = null;
      if (testava && !estado.andamento) {
        acabouDeTestar = !estado.falha;
        tela.aba = "resumo";
        tela.erro = 0;
        tela.passo = 0;
      }
    } catch (erro) {
      problema =
        erro instanceof TypeError
          ? 'O painel está desligado. Abra-o com "npm run abrir".'
          : String(erro instanceof Error ? erro.message : erro);
    }
    carregando = false;
    desenhar();
    if (paginaPronta && !estado.andamento) marcarProdutos();
    if (estado.andamento && !problema) setTimeout(atualizar, 500);
  }

  async function testar() {
    let comecou = false;
    try {
      comecou = (await pedir("analises", "POST")).ok;
      estado.falha = null;
    } catch {
      // O atualizar() mostra o motivo.
    }
    // Primeiro a janela muda para a do teste, e o robô sai dela.
    await atualizar();
    if (comecou && tela.aberto) await passear();
  }

  document.documentElement.append(casa);
  // Mexer na página antes de a loja terminar de montá-la atrapalharia a loja.
  let paginaPronta = false;
  const aoFicarPronta = () =>
    setTimeout(() => {
      paginaPronta = true;
      marcarProdutos();
      vigiarProdutos();
    }, 200);
  if (document.readyState === "complete") aoFicarPronta();
  else addEventListener("load", aoFicarPronta, { once: true });
  // A loja troca de página sem recarregar, e o robô acompanha.
  const aoNavegar = () => {
    const { nome, valor } = lerDoEndereco();
    if (nome === "desencalha-erro") irParaErro(Number(valor) - 1);
    else desenhar();
  };
  /** @type {EventTarget | undefined} */
  const navegacao = Reflect.get(window, "navigation");
  if (navegacao) {
    navegacao.addEventListener("navigatesuccess", aoNavegar);
  } else {
    addEventListener("popstate", aoNavegar);
  }

  desenhar();
  atualizar().then(() => {
    const e = dados?.listaDeErros[tela.erro];
    if (chegada.nome === "desencalha-erro" && e) marcar(e);
  });
})();

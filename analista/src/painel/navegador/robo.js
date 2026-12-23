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

  /** @type {{aberto: boolean, aba: Aba, erro: number, passo: number}} */
  let tela = { aberto: false, aba: "resumo", erro: 0, passo: 0 };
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
.olhos { transform-origin: 48px 47px; animation: piscar 5s infinite; }
.testando .olhos { animation: olhar 1.6s ease-in-out infinite; }
.testando .luz { animation: acender 0.8s steps(2) infinite; }
@keyframes boiar { 50% { transform: translateY(3px) rotate(5deg); } }
@keyframes piscar { 0%, 94%, 100% { transform: none; } 97% { transform: scaleY(0.1); } }
@keyframes olhar { 0%, 100% { transform: translateX(-4px); } 50% { transform: translateX(4px); } }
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
.pe { flex: none; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 10px; padding: 12px 16px 14px; border-top: 1px solid #d5dfe3; }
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
.foto { display: block; width: 100%; height: 218px; margin-bottom: 12px; border: 1px solid #d5dfe3; border-radius: 14px; background: #e6f1f4; object-fit: contain; }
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
.fora { visibility: hidden; }
.voo { position: fixed; z-index: 2147483001; top: 0; left: 0; width: 84px; offset-rotate: 0deg; pointer-events: none; filter: drop-shadow(0 6px 8px #0f2a3d55); }
.voo .onda { display: none; }
.voo .robo { position: relative; }
.voo i { position: absolute; top: 60%; left: 50%; width: 300px; height: 230px; margin-left: -150px; background: linear-gradient(#ffd24ab3, #ffd24a1a 85%, transparent); clip-path: polygon(44% 0, 56% 0, 100% 100%, 0 100%); }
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
    if (!dados) return "Oi! Ainda não conheço a sua loja.";
    if (acabouDeTestar) {
      return dados.erros === 0
        ? "Terminei! Não achei nenhum erro."
        : `Terminei! Achei ${contar(dados.erros, "erro", "erros")}.`;
    }
    if (dados.graves > 0) {
      return `${contar(dados.graves, "erro está impedindo", "erros estão impedindo")} compras.`;
    }
    if (dados.parados > 0) {
      return `${contar(dados.parados, "produto está parado", "produtos estão parados")}.`;
    }
    return "Tudo navegando bem por aqui.";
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
    const i = Math.min(Math.max(tela.erro, 0), d.erros - 1);
    const e = /** @type {ErroDoPainel} */ (d.listaDeErros[i]);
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

      for (const { slug, item } of vitrine) {
        item.className = a.produtos[slug] ?? "";
      }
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

  /**
   * O robô dá uma volta pela página com a lanterna acesa e volta para o canto.
   * O teste já começou: o passeio só mostra o que ele está fazendo.
   */
  async function passear() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const largura = innerWidth;
    const altura = innerHeight;
    const saida = tudo.querySelector(".robo")?.getBoundingClientRect();
    const casa = `${largura - 58} ${altura - 48}`;
    const inicio = saida
      ? `${saida.x + saida.width / 2} ${saida.y + saida.height / 2}`
      : casa;
    const ponto = (/** @type {number} */ a, /** @type {number} */ b) =>
      `${Math.round(largura * a)} ${Math.round(altura * b)}`;
    // Três passadas, de um lado ao outro, descendo a tela.
    const caminho = [
      `M${inicio}`,
      `C${ponto(0.75, 0.12)} ${ponto(0.4, 0.12)} ${ponto(0.18, 0.16)}`,
      `C${ponto(0.05, 0.2)} ${ponto(0.05, 0.36)} ${ponto(0.2, 0.38)}`,
      `C${ponto(0.4, 0.42)} ${ponto(0.6, 0.34)} ${ponto(0.8, 0.38)}`,
      `C${ponto(0.94, 0.42)} ${ponto(0.94, 0.58)} ${ponto(0.8, 0.62)}`,
      `C${ponto(0.55, 0.68)} ${ponto(0.35, 0.6)} ${ponto(0.18, 0.68)}`,
      `C${ponto(0.06, 0.76)} ${ponto(0.4, 0.92)} ${casa}`,
    ].join(" ");

    const voo = cria("div", { class: "voo testando" }, cria("i"), robo());
    voo.style.offsetPath = `path("${caminho}")`;
    sombra.append(voo);
    tudo.classList.add("fora");
    tela.aberto = false;
    desenhar();

    const animacao = voo.animate(
      [
        { offsetDistance: "0%", offsetRotate: "0deg" },
        { offsetDistance: "18%", offsetRotate: "-14deg" },
        { offsetDistance: "42%", offsetRotate: "12deg" },
        { offsetDistance: "70%", offsetRotate: "-12deg" },
        { offsetDistance: "90%", offsetRotate: "10deg" },
        { offsetDistance: "100%", offsetRotate: "0deg" },
      ],
      { duration: 3800, easing: "cubic-bezier(0.45, 0, 0.3, 1)", fill: "both" },
    );
    /** @type {Set<Element>} */
    const vistos = new Set();
    const olhar = () => {
      if (animacao.playState !== "running") return;
      const { x: esquerda, y: topo, width } = voo.getBoundingClientRect();
      const alvo = document
        .elementsFromPoint(esquerda + width / 2, topo + 150)
        .find((e) => e.matches("img, a, button, input, h1, h2, p"));
      if (alvo && !vistos.has(alvo)) {
        vistos.add(alvo);
        alvo.animate(
          [
            { outline: "3px solid #ffd24a", outlineOffset: "2px" },
            { outline: "3px solid #ffd24a00", outlineOffset: "10px" },
          ],
          { duration: 900, easing: "ease-out" },
        );
      }
      requestAnimationFrame(olhar);
    };
    requestAnimationFrame(olhar);
    await animacao.finished.catch(() => {});
    voo.remove();
    tudo.classList.remove("fora");
    abrir(true);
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
        { class: "janela", "aria-label": "Robô do Desencalha" },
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
                { class: "botao cheio", href: pasta, target: "_blank" },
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
    tela.aberto = aberto;
    desenhar();
    foco(aberto ? ".fechar" : ".chamar");
  }

  function mostrar(/** @type {Partial<typeof tela>} */ nova) {
    tela = { ...tela, ...nova };
    acabouDeTestar = false;
    desenhar();
    const meio = tudo.querySelector(".meio");
    if (meio) meio.scrollTop = 0;
    foco(`[data-aba=${tela.aba}]`);
  }

  const irParaErro = (/** @type {number} */ erro) =>
    mostrar({ aba: "erros", erro });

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
    if (comecou) void passear();
    await atualizar();
  }

  document.documentElement.append(casa);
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

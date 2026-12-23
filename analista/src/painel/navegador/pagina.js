// @ts-check
// O painel funciona sem isto, com tudo em uma página só. Aqui entram as áreas, a
// escolha do produto, os filtros, a ordem da tabela e as marcas do plano.
{
  const areas = [...document.querySelectorAll(".area")];
  const abas = [...document.querySelectorAll(".topo nav a")];
  const lateral = document.querySelector(".detalhes");
  /** @type {NodeListOf<HTMLElement>} */
  const detalhesNaPagina = document.querySelectorAll("[data-detalhe]");
  const detalhes = [...detalhesNaPagina];
  /** @type {NodeListOf<HTMLElement>} */
  const cartoesNaPagina = document.querySelectorAll(
    ".prateleira [data-escolher]",
  );
  const cartoes = [...cartoesNaPagina];

  const escolher = (/** @type {Element | null | undefined} */ detalhe) => {
    if (!detalhe) return;
    for (const outro of detalhes) {
      outro.classList.toggle("aberto", outro === detalhe);
    }
    for (const cartao of cartoes) {
      if (cartao.dataset.escolher === detalhe.id) {
        cartao.setAttribute("aria-current", "true");
      } else {
        cartao.removeAttribute("aria-current");
      }
    }
    lateral?.scrollTo(0, 0);
  };

  // Com uma coluna só, o detalhe fica antes das prateleiras, fora da tela.
  const temUmaColuna = () =>
    !!lateral && getComputedStyle(lateral).position === "static";
  const mostrar = (/** @type {HTMLElement} */ alvo) => {
    if (temUmaColuna()) {
      alvo.scrollIntoView();
      return;
    }
    scrollTo(0, 0);
    if (!alvo.matches("[data-detalhe]")) lateral?.scrollTo(0, alvo.offsetTop);
  };

  /** Abre a área que contém o alvo do endereço, como "#erro-3". */
  const abrir = () => {
    const alvo = document.getElementById(
      decodeURIComponent(location.hash.slice(1)),
    );
    const area = alvo?.closest(".area") ?? areas[0];
    if (!area) return;
    for (const outra of areas) outra.classList.toggle("aberta", outra === area);
    for (const aba of abas) {
      if (aba.getAttribute("href") === `#${area.id}`) {
        aba.setAttribute("aria-current", "page");
      } else {
        aba.removeAttribute("aria-current");
      }
    }
    const detalhe = alvo?.closest("[data-detalhe]");
    escolher(detalhe);
    if (alvo && detalhe) requestAnimationFrame(() => mostrar(alvo));
    else if (alvo && alvo !== area) alvo.scrollIntoView();
    // O navegador rola sozinho até a área. Isto desfaz, logo depois.
    else requestAnimationFrame(() => scrollTo(0, 0));
  };
  document.body.classList.add("com-abas");
  escolher(detalhes[0]);
  addEventListener("hashchange", abrir);
  abrir();

  /** Troca o detalhe sem tirar a página do lugar. */
  const irPara = (/** @type {string} */ id) => {
    history.pushState(null, "", `#${id}`);
    const detalhe = detalhes.find((d) => d.id === id);
    escolher(detalhe);
    /** @type {HTMLElement | null | undefined} */
    const titulo = detalhe?.querySelector("h2");
    titulo?.focus({ preventScroll: true });
    if (temUmaColuna()) lateral?.scrollIntoView();
  };
  document.querySelector(".loja")?.addEventListener("click", (evento) => {
    /** @type {HTMLElement | null} */
    const link = /** @type {Element} */ (evento.target).closest(
      "[data-escolher]",
    );
    const { ctrlKey, metaKey, shiftKey } = /** @type {MouseEvent} */ (evento);
    if (!link?.dataset.escolher || ctrlKey || metaKey || shiftKey) return;
    evento.preventDefault();
    irPara(link.dataset.escolher);
  });

  // A barra do vídeo cobre a prova. Ela só aparece depois do clique.
  for (const video of document.querySelectorAll("video")) {
    video.controls = false;
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Ver o vídeo";
    botao.addEventListener("click", () => {
      botao.remove();
      video.controls = true;
      video.dataset.tocando = "";
      video.focus();
      void video.play();
    });
    video.after(botao);
  }

  // As fotos dos produtos vêm da loja. Com ela fechada, fica só o fundo.
  /** @type {NodeListOf<HTMLImageElement>} */
  const fotos = document.querySelectorAll(".retrato img");
  for (const foto of fotos) {
    const esconder = () => foto.remove();
    if (foto.complete && foto.naturalWidth === 0 && foto.currentSrc) esconder();
    else foto.addEventListener("error", esconder);
  }

  // Copiar e salvar o relatório.
  /** @type {NodeListOf<HTMLButtonElement>} */
  const copiadores = document.querySelectorAll(
    "[data-copiar], [data-copiar-tudo]",
  );
  const avisoDaCopia = document.createElement("p");
  avisoDaCopia.className = "so-leitor";
  avisoDaCopia.setAttribute("role", "status");
  document.querySelector("#relatorio")?.append(avisoDaCopia);
  const textos = [...copiadores].flatMap(({ dataset }) => dataset.copiar ?? []);
  for (const botao of copiadores) {
    const nome = botao.textContent;
    const { copiar, copiarTudo } = botao.dataset;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let volta;
    botao.hidden = false;
    botao.addEventListener("click", async () => {
      const texto =
        copiar ?? [copiarTudo, ...textos].join("\n\n----------\n\n");
      let resultado = "Copiado";
      try {
        await navigator.clipboard.writeText(texto);
      } catch {
        resultado = "Não deu para copiar";
      }
      botao.textContent = resultado;
      avisoDaCopia.textContent = resultado;
      clearTimeout(volta);
      volta = setTimeout(() => {
        botao.textContent = nome;
        avisoDaCopia.textContent = "";
      }, 2500);
    });
  }
  /** @type {HTMLButtonElement | null} */
  const imprimir = document.querySelector("[data-imprimir]");
  if (imprimir) {
    imprimir.hidden = false;
    imprimir.addEventListener("click", () => print());
  }
  // O navegador sugere o título da página como nome do PDF.
  const tituloDaPagina = document.title;
  addEventListener("beforeprint", () => {
    if (document.querySelector("#relatorio.aberta")) {
      document.title = "Navigg, relatório para o desenvolvimento";
    }
  });
  addEventListener("afterprint", () => {
    document.title = tituloDaPagina;
  });

  /** @type {NodeListOf<HTMLButtonElement>} */
  const filtros = document.querySelectorAll("[data-filtro]");
  for (const filtro of filtros) {
    filtro.parentElement?.removeAttribute("hidden");
    filtro.addEventListener("click", () => {
      for (const outro of filtros) {
        outro.setAttribute("aria-pressed", String(outro === filtro));
      }
      const { filtro: qual = "todos" } = filtro.dataset;
      /** @type {NodeListOf<HTMLElement>} */
      const prateleiras = document.querySelectorAll(".prateleira");
      for (const prateleira of prateleiras) {
        /** @type {HTMLElement[]} */
        const itens = [...prateleira.querySelectorAll("li")];
        for (const item of itens) {
          const grupos = item.dataset.grupos?.split(" ") ?? [];
          item.hidden = qual !== "todos" && !grupos.includes(qual);
        }
        prateleira.hidden = itens.every((item) => item.hidden);
      }
    });
  }

  /** @type {NodeListOf<HTMLTableRowElement>} */
  const linhas = document.querySelectorAll(".todos tbody tr");
  const colunas = [...document.querySelectorAll(".todos thead th")];
  colunas.forEach((coluna, i) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = coluna.textContent;
    coluna.replaceChildren(botao);
    botao.addEventListener("click", () => {
      const descer = coluna.getAttribute("aria-sort") !== "descending";
      for (const outra of colunas) outra.removeAttribute("aria-sort");
      coluna.setAttribute("aria-sort", descer ? "descending" : "ascending");
      const valor = (/** @type {HTMLTableRowElement} */ linha) => {
        const celula = linha.cells[i];
        return celula?.dataset.valor ?? celula?.textContent?.trim() ?? "";
      };
      const ordem = [...linhas].sort((a, b) =>
        valor(a).localeCompare(valor(b), "pt-BR", { numeric: true }),
      );
      // Texto começa de A a Z; número, do maior para o menor.
      const ehNumero = linhas[0]?.cells[i]?.dataset.valor !== undefined;
      if (ehNumero) ordem.sort((a, b) => Number(valor(a)) - Number(valor(b)));
      if (descer === ehNumero) ordem.reverse();
      linhas[0]?.parentElement?.append(...ordem);
    });
  });

  const GUARDADOS = "desencalha-feitos";
  const progresso = document.querySelector("progress");
  /** @type {NodeListOf<HTMLInputElement>} */
  const passosNaPagina = document.querySelectorAll("[data-chave]");
  const passos = [...passosNaPagina];
  /** @type {Set<string | undefined>} */
  let feitos = new Set();
  try {
    feitos = new Set(JSON.parse(localStorage.getItem(GUARDADOS) ?? "[]"));
  } catch {
    // Sem poder guardar, as marcas valem só enquanto a página está aberta.
  }

  /** Os passos do plano que resolvem este produto. */
  const passosDe = (/** @type {HTMLElement} */ detalhe) => {
    const quais = detalhe.dataset.passos?.split(" ") ?? [];
    return passos.filter((passo) => quais.includes(passo.dataset.passo ?? ""));
  };
  const estaResolvido = (/** @type {HTMLElement} */ detalhe) => {
    const seus = passosDe(detalhe);
    return seus.length > 0 && seus.every((passo) => passo.checked);
  };

  /** Repete nas prateleiras e na barra o que está marcado no plano. */
  const atualizar = () => {
    if (progresso) {
      progresso.hidden = passos.length === 0;
      progresso.value = passos.filter((passo) => passo.checked).length;
    }
    let resolvidos = 0;
    let total = 0;
    for (const cartao of cartoes) {
      const detalhe = detalhes.find((d) => d.id === cartao.dataset.escolher);
      const item = cartao.closest("li");
      const selo = cartao.querySelector(".selo");
      if (!detalhe || !item || !selo) continue;
      const pronto = estaResolvido(detalhe);
      item.classList.toggle("resolvido", pronto);
      selo.classList.toggle("feito", pronto);
      /** @type {HTMLElement} */ (selo).dataset.texto ??=
        selo.textContent ?? "";
      selo.textContent = pronto
        ? "Resolvido"
        : (/** @type {HTMLElement} */ (selo).dataset.texto ?? "");
      if (item.dataset.grupos?.split(" ").includes("precisa")) {
        total++;
        if (pronto) resolvidos++;
      }
      const botao = detalhe.querySelector("[data-resolver]");
      if (botao) {
        botao.removeAttribute("hidden");
        botao.textContent = pronto ? "Desfazer" : "Já resolvi";
      }
    }
    const andamento = document.querySelector(".andamento");
    if (andamento) {
      andamento.textContent =
        resolvidos === 0
          ? ""
          : resolvidos === total
            ? "Tudo resolvido! Teste a loja de novo para confirmar."
            : `${resolvidos} de ${total} resolvidos`;
    }
  };

  const marcar = (
    /** @type {HTMLInputElement} */ passo,
    /** @type {boolean} */ feito,
  ) => {
    passo.checked = feito;
    if (feito) feitos.add(passo.dataset.chave);
    else feitos.delete(passo.dataset.chave);
    try {
      localStorage.setItem(GUARDADOS, JSON.stringify([...feitos]));
    } catch {
      // Igual acima.
    }
  };
  for (const passo of passos) {
    passo.checked = feitos.has(passo.dataset.chave);
    passo.addEventListener("change", () => {
      marcar(passo, passo.checked);
      atualizar();
    });
  }
  for (const detalhe of detalhes) {
    detalhe.querySelector("[data-resolver]")?.addEventListener("click", () => {
      const feito = !estaResolvido(detalhe);
      for (const passo of passosDe(detalhe)) marcar(passo, feito);
      atualizar();
      if (!feito) return;
      // Segue para o próximo que ainda precisa de alguma coisa.
      const falta = (/** @type {HTMLElement} */ d) =>
        passosDe(d).length > 0 && !estaResolvido(d);
      const daqui = detalhes.indexOf(detalhe);
      const proximo = detalhes.slice(daqui).find(falta) ?? detalhes.find(falta);
      if (proximo) irPara(proximo.id);
    });
  }
  atualizar();
  // Quem volta ao painel continua de onde parou.
  if (!location.hash) {
    escolher(
      detalhes.find((d) => passosDe(d).length > 0 && !estaResolvido(d)) ??
        detalhes[0],
    );
  }
}

// Os olhos do nome acompanham o mouse, como os do robô.
{
  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  const nome = document.querySelector(".nome");
  const pupilas = nome?.querySelector(".pupilas");
  addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      if (!nome || semMovimento.matches) return;
      const { left, top, width, height } = nome.getBoundingClientRect();
      const x = clientX - (left + width * 0.8);
      const y = clientY - (top + height / 2);
      const longe = Math.max(Math.hypot(x, y), 40);
      pupilas?.setAttribute(
        "transform",
        `translate(${(x / longe) * 8 - 4} ${(y / longe) * 8 - 3})`,
      );
    },
    { passive: true },
  );
}

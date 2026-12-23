// @ts-check
// O painel funciona sem isto, com tudo em uma página só. Aqui entram as abas, os
// filtros, a ordem da tabela e as marcas do plano.
{
  const areas = [...document.querySelectorAll(".area")];
  const abas = [...document.querySelectorAll(".lado nav a")];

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
    if (alvo && alvo !== area) alvo.scrollIntoView();
    // O navegador rola sozinho até a área. Isto desfaz, logo depois.
    else requestAnimationFrame(() => scrollTo(0, 0));
  };
  document.body.classList.add("com-abas");
  addEventListener("hashchange", abrir);
  abrir();

  // A barra do vídeo cobre a prova. Ela só aparece depois do clique.
  for (const video of document.querySelectorAll("video")) {
    video.controls = false;
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Ver o vídeo";
    botao.addEventListener("click", () => {
      botao.remove();
      video.controls = true;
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

  /** @type {NodeListOf<HTMLButtonElement>} */
  const filtros = document.querySelectorAll("[data-filtro]");
  /** @type {NodeListOf<HTMLTableRowElement>} */
  const linhas = document.querySelectorAll(".todos tbody tr");
  for (const filtro of filtros) {
    filtro.parentElement?.removeAttribute("hidden");
    filtro.addEventListener("click", () => {
      for (const outro of filtros) {
        outro.setAttribute("aria-pressed", String(outro === filtro));
      }
      const { filtro: qual } = filtro.dataset;
      for (const linha of linhas) {
        linha.hidden = qual !== "todos" && linha.dataset.situacao !== qual;
      }
    });
  }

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
  const passos = document.querySelectorAll("[data-chave]");
  /** @type {Set<string | undefined>} */
  let feitos = new Set();
  try {
    feitos = new Set(JSON.parse(localStorage.getItem(GUARDADOS) ?? "[]"));
  } catch {
    // Sem poder guardar, as marcas valem só enquanto a página está aberta.
  }
  const contar = () => {
    mostrarTarefa();
    if (!progresso) return;
    progresso.hidden = passos.length === 0;
    progresso.value = [...passos].filter((passo) => passo.checked).length;
  };

  // "Comece por aqui" mostra uma tarefa por vez, a primeira que falta ou a que a
  // pessoa escolheu na fila.
  const foco = document.querySelector(".foco");
  /** @type {string | undefined} */
  let escolhida;
  const QUANTAS_NA_FILA = 4;
  const mostrarTarefa = () => {
    if (!foco) return;
    const faltam = [...passos]
      .filter((passo) => !passo.checked)
      .map((passo) => passo.dataset.passo);
    const atual = faltam.includes(escolhida) ? escolhida : faltam[0];
    /** @type {NodeListOf<HTMLElement>} */
    const tarefas = foco.querySelectorAll("[data-tarefa]");
    for (const tarefa of tarefas) {
      tarefa.hidden = tarefa.dataset.tarefa !== atual;
    }
    const fila = faltam
      .filter((passo) => passo !== atual)
      .slice(0, QUANTAS_NA_FILA);
    /** @type {NodeListOf<HTMLElement>} */
    const itens = foco.querySelectorAll("[data-fila]");
    for (const item of itens) item.hidden = !fila.includes(item.dataset.fila);
    foco.querySelector(".fila h3")?.toggleAttribute("hidden", !fila.length);
    foco.querySelector(".tudo-feito")?.toggleAttribute("hidden", !!atual);
    const andamento = foco.querySelector("[data-andamento]");
    if (andamento) {
      const feitas = passos.length - faltam.length;
      andamento.textContent = `${feitas} de ${passos.length} feitos`;
      andamento.toggleAttribute("hidden", feitas === 0);
    }
  };
  /** Leva o leitor de tela e o teclado para a tarefa que apareceu. */
  const focarTarefa = () => {
    /** @type {HTMLElement | null | undefined} */
    const titulo = foco?.querySelector("[data-tarefa]:not([hidden]) h3");
    titulo?.focus({ preventScroll: true });
  };
  const marcar = (
    /** @type {string | undefined} */ qual,
    /** @type {boolean} */ feito,
  ) => {
    const passo = [...passos].find((p) => p.dataset.passo === qual);
    if (!passo) return;
    passo.checked = feito;
    passo.dispatchEvent(new Event("change"));
  };
  foco?.addEventListener("click", (evento) => {
    const alvo = /** @type {Element} */ (evento.target);
    /** @type {HTMLElement | null} */
    const item = alvo.closest("[data-fila]");
    /** @type {HTMLElement | null} */
    const feito = alvo.closest("[data-feito]");
    const aviso = foco.querySelector(".desfazer");
    if (!item && !feito) return;
    aviso?.replaceChildren();
    if (item) {
      escolhida = item.dataset.fila;
      mostrarTarefa();
    } else if (feito) {
      const qual = feito.dataset.feito;
      marcar(qual, true);
      const desfazer = document.createElement("button");
      desfazer.type = "button";
      desfazer.textContent = "Desfazer";
      desfazer.addEventListener("click", () => {
        escolhida = qual;
        marcar(qual, false);
        aviso?.replaceChildren();
        focarTarefa();
      });
      aviso?.replaceChildren("Passo marcado como feito. ", desfazer);
    }
    focarTarefa();
  });
  /** @type {NodeListOf<HTMLElement>} */
  const botoesDeFeito = document.querySelectorAll("[data-feito]");
  for (const botao of botoesDeFeito) botao.hidden = false;

  for (const passo of passos) {
    const { chave } = passo.dataset;
    passo.checked = feitos.has(chave);
    passo.addEventListener("change", () => {
      if (passo.checked) feitos.add(chave);
      else feitos.delete(chave);
      try {
        localStorage.setItem(GUARDADOS, JSON.stringify([...feitos]));
      } catch {
        // Igual acima.
      }
      contar();
    });
  }
  contar();
}

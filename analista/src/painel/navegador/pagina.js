// @ts-check
// O painel funciona sem isto, com tudo em uma página só. Aqui entram as abas, os
// filtros, a ordem da tabela e as marcas do plano.
{
  const areas = [...document.querySelectorAll(".area")];
  const abas = [...document.querySelectorAll(".topo nav a")];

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
    if (!progresso) return;
    progresso.hidden = passos.length === 0;
    progresso.value = [...passos].filter((passo) => passo.checked).length;
  };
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

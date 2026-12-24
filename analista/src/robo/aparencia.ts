// O que qualquer página de qualquer loja precisa ter, sem saber para que ela
// serve. Uma leitura só da página inteira, para não deixar o robô lento.
import type { Page } from "playwright";
import { REGRAS } from "../regras.ts";
import { calcularContraste } from "./elementos.ts";
import type { Execucao } from "./execucao.ts";
import { mapa } from "./mapa.ts";
import type { TipoDeErro } from "./tipos.ts";

type Problema =
  | "vazia"
  | "incompleto"
  | "apagado"
  | "pequeno"
  | "sobreposto"
  | "coberto"
  | "deformada"
  | "sem-nome"
  | "sem-desenho"
  | "sem-opcoes"
  | "sem-coluna"
  | "sem-destino";

interface Achado {
  problema: Problema;
  /** O que o cliente lê ali, ou o elemento, quando não há texto. */
  nome: string;
  medida: string;
}

interface Limites {
  contraste: number;
  letra: number;
  /** O que já tem uma conferência própria. */
  menos: string;
  /** Só olha dentro disto. */
  dentro: string;
}

const MARCA = "data-navigg-achado";

/** Roda dentro da página, então não pode usar nada de fora dela. */
function olharAparencia(
  { contraste, letra, menos, dentro }: Limites,
  medir: (elemento: Element) => number | null,
): Achado[] {
  const achados: Achado[] = [];
  const nomeDe = (e: Element) => {
    const imagem = e.querySelector("img[alt]:not([alt=''])");
    const texto =
      (e as HTMLElement).innerText?.trim() ||
      e.getAttribute("aria-label") ||
      e.getAttribute("title") ||
      imagem?.getAttribute("alt") ||
      "";
    return texto.replace(/\s+/g, " ").slice(0, 80);
  };
  const etiqueta = (e: Element) =>
    (e.cloneNode(false) as Element).outerHTML
      .replace(/ data-navigg-achado="[^"]*"/, "")
      .replace(/<\/[^>]+>$/, "")
      .slice(0, 120);
  const anotar = (e: Element, problema: Problema, medida = "") => {
    const nome = nomeDe(e) || etiqueta(e);
    // Um elemento pode ter mais de um problema, então ele guarda todos.
    const numero = `n${achados.length}`;
    const outros = e.getAttribute("data-navigg-achado");
    e.setAttribute(
      "data-navigg-achado",
      outros ? `${outros} ${numero}` : numero,
    );
    achados.push({ problema, nome, medida });
  };
  const aparece = (e: Element) => {
    const { width, height } = e.getBoundingClientRect();
    return (
      width > 1 && height > 1 && e.checkVisibility({ visibilityProperty: true })
    );
  };
  const todos = (seletor: string) =>
    [...document.querySelectorAll(seletor)].filter(
      (e) => e.closest(dentro) && aparece(e),
    );

  // Uma área com título e mais nada, ou uma lista sem itens.
  const temConteudo = (area: Element) => {
    const copia = area.cloneNode(true) as Element;
    for (const t of copia.querySelectorAll("h1, h2, h3")) t.remove();
    return (
      copia.textContent.trim() !== "" ||
      copia.querySelector("img, video, input, select, button, iframe") !== null
    );
  };
  for (const area of todos("main section, main article, main aside")) {
    if (area.querySelector("h1, h2, h3") && !temConteudo(area))
      anotar(area, "vazia");
  }
  if (!temConteudo(document.querySelector("main") ?? document.body))
    anotar(document.querySelector("main") ?? document.body, "vazia");

  // Em uma lista, quem não tem uma parte que todos os outros têm.
  const partesDe = (item: Element) =>
    new Set(
      [item, ...item.querySelectorAll("*")]
        .filter((e) => !e.closest("svg") || e.localName === "svg")
        .flatMap((e) => {
          const temTexto = [...e.childNodes].some(
            (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
          );
          return temTexto
            ? [e.localName, `${e.localName} com texto`]
            : e.localName;
        }),
    );
  for (const lista of todos("main ul, main ol, main tbody")) {
    const itens = [...lista.children].map((e) => ({ e, partes: partesDe(e) }));
    if (itens.length < 3) continue;
    const partes = new Set(itens.flatMap((i) => [...i.partes]));
    for (const parte of partes) {
      const sem = itens.filter((i) => !i.partes.has(parte));
      if (sem.length !== 1) continue;
      anotar(sem[0]!.e, "incompleto", parte);
      break;
    }
  }

  // Quem tem um texto próprio, e não só o dos filhos.
  const textos = todos("body *").filter(
    (e) =>
      !e.matches("script, style, noscript, option, svg *") &&
      !e.closest("[aria-hidden=true], :disabled") &&
      [...e.childNodes].some(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
      ),
  );
  for (const texto of textos) {
    if (menos && texto.matches(menos)) continue;
    const tamanho = parseFloat(getComputedStyle(texto).fontSize);
    if (tamanho < letra) anotar(texto, "pequeno", `${tamanho} pixels`);
    const medido = medir(texto);
    if (medido !== null && medido < contraste)
      anotar(texto, "apagado", `${medido.toFixed(1).replace(".", ",")} para 1`);
  }

  // Dois textos no mesmo lugar. O que fica preso na tela passa por cima mesmo.
  const preso = (e: Element | null): boolean =>
    e !== null &&
    (["fixed", "sticky"].includes(getComputedStyle(e).position) ||
      preso(e.parentElement));
  const caixas = textos
    .filter((e) => !preso(e))
    .map((e) => {
      const faixa = document.createRange();
      faixa.selectNodeContents(e);
      return { e, c: faixa.getBoundingClientRect() };
    });
  for (const [i, { e: a, c: x }] of caixas.entries()) {
    for (const { e: b, c: y } of caixas.slice(i + 1)) {
      if (a.contains(b) || b.contains(a)) continue;
      const largura = Math.min(x.right, y.right) - Math.max(x.left, y.left);
      const altura = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
      if (largura <= 0 || altura <= 0) continue;
      const menor = Math.min(x.width * x.height, y.width * y.height);
      if (largura * altura > menor / 2) anotar(b, "sobreposto", nomeDe(a));
    }
  }

  for (const img of todos("img") as HTMLImageElement[]) {
    const { width, height } = img.getBoundingClientRect();
    if (img.naturalWidth === 0 || width < 20) continue;
    if (getComputedStyle(img).objectFit !== "fill") continue;
    const esticou = width / height / (img.naturalWidth / img.naturalHeight);
    if (esticou > 1.15 || esticou < 0.87)
      anotar(img, "deformada", `${Math.round(width)} x ${Math.round(height)}`);
  }

  for (const e of todos("a, button")) {
    if (!nomeDe(e)) anotar(e, "sem-nome");
    // Um nome só para leitores de tela não ajuda quem olha. O desenho também
    // pode vir do estilo, como um fundo ou um "×" posto antes do texto.
    const temEstilo = [e, ...e.querySelectorAll("*")].some(
      (parte) =>
        getComputedStyle(parte).backgroundImage !== "none" ||
        ["::before", "::after"].some(
          (lado) =>
            !["none", "normal"].includes(getComputedStyle(parte, lado).content),
        ),
    );
    const desenhos = [...e.querySelectorAll("svg")];
    const nadaDesenhado = desenhos.every((svg) => {
      const { width, height } = svg.getBBox();
      return width === 0 && height === 0;
    });
    if (
      nomeDe(e) &&
      nadaDesenhado &&
      !temEstilo &&
      !(e as HTMLElement).innerText.trim() &&
      !e.querySelector("img, video, canvas, picture, object")
    )
      anotar(e, "sem-desenho");
    if (e.localName !== "a") continue;
    const href = e.getAttribute("href")?.trim() ?? "";
    if (href === "" || href === "#" || href.startsWith("javascript:"))
      anotar(e, "sem-destino");
  }
  for (const campo of todos(
    "input:not([type=hidden]), select, textarea",
  ) as HTMLInputElement[]) {
    const temNome =
      (campo.labels?.length ?? 0) > 0 ||
      campo.getAttribute("aria-label") ||
      campo.getAttribute("aria-labelledby") ||
      campo.title;
    if (!temNome) anotar(campo, "sem-nome");
  }
  for (const img of todos("img:not([alt])")) anotar(img, "sem-nome");

  for (const lista of todos("select:enabled") as HTMLSelectElement[]) {
    if ([...lista.options].every((o) => !o.text.trim()))
      anotar(lista, "sem-opcoes");
  }

  // Uma coluna com dados e sem título. O canto de cima pode ficar vazio.
  for (const tabela of todos("table") as HTMLTableElement[]) {
    const titulos = [...(tabela.tHead?.rows[0]?.cells ?? [])];
    const linhas = [...tabela.tBodies].flatMap((corpo) => [...corpo.rows]);
    const todas = [...titulos, ...linhas.flatMap((l) => [...l.cells])];
    if (todas.some((c) => c.colSpan > 1 || c.rowSpan > 1)) continue;
    for (const [i, titulo] of titulos.entries()) {
      const temDados = linhas.some((l) => l.cells[i]?.innerText.trim());
      if (i === 0 || !temDados || nomeDe(titulo)) continue;
      if (!titulo.querySelector("img, svg, input"))
        anotar(titulo, "sem-coluna");
    }
  }

  // Por último, porque rola a página.
  const antes = window.scrollY;
  for (const e of todos("a[href], button:enabled, input:enabled, select")) {
    if (menos && e.matches(menos)) continue;
    e.scrollIntoView({ block: "center", behavior: "instant" });
    const c = e.getClientRects()[0]!;
    const naFrente = document.elementFromPoint(
      c.left + c.width / 2,
      c.top + c.height / 2,
    );
    if (!naFrente || e.contains(naFrente)) continue;
    // O clique no nome de um campo também chega nele.
    if (e.closest("label")?.contains(naFrente)) continue;
    // Um link em volta da imagem recebe o clique por ela.
    if (naFrente.contains(e) && naFrente.localName !== "div") continue;
    anotar(e, "coberto", etiqueta(naFrente));
  }
  window.scrollTo({ top: antes, behavior: "instant" });
  return achados;
}

interface Relatado {
  tipo: TipoDeErro;
  descricao: (nome: string, medida: string) => string;
  esperado: string;
  aconteceu: (medida: string) => string;
}

const RELATOS: Record<Problema, Relatado> = {
  vazia: {
    tipo: "secao-vazia",
    descricao: (nome) => `A área "${nome}" está vazia`,
    esperado: "Uma área com título tem alguma coisa dentro",
    aconteceu: () => "Só o título aparece",
  },
  incompleto: {
    tipo: "secao-vazia",
    descricao: (nome) => `Falta uma parte em "${nome}"`,
    esperado: "Os itens de uma lista têm as mesmas partes",
    aconteceu: (medida) => `Só este item não tem: ${medida}`,
  },
  apagado: {
    tipo: "texto-invisivel",
    descricao: (nome) =>
      `O texto "${nome}" tem quase a mesma cor do fundo e não dá para ler`,
    esperado: `O contraste com o fundo é de pelo menos ${REGRAS.robo.contrasteMinimo} para 1`,
    aconteceu: (medida) => `O contraste é de ${medida}`,
  },
  pequeno: {
    tipo: "texto-invisivel",
    descricao: (nome) => `O texto "${nome}" é pequeno demais para ler`,
    esperado: `As letras têm pelo menos ${REGRAS.robo.letraMinima} pixels`,
    aconteceu: (medida) => `As letras têm ${medida}`,
  },
  sobreposto: {
    tipo: "texto-invisivel",
    descricao: (nome) => `O texto "${nome}" está em cima de outro`,
    esperado: "Cada texto tem o seu espaço",
    aconteceu: (medida) => `Ele ocupa o mesmo lugar de "${medida}"`,
  },
  coberto: {
    tipo: "clique-coberto",
    descricao: (nome) => `Algo cobre "${nome}", e o clique não chega nele`,
    esperado: "O clique chega no elemento",
    aconteceu: (medida) => `Quem recebe o clique é ${medida}`,
  },
  deformada: {
    tipo: "foto-deformada",
    descricao: () => "Uma foto aparece esticada ou achatada",
    esperado: "A foto mantém a proporção dela",
    aconteceu: (medida) => `Ela foi forçada a caber em ${medida} pixels`,
  },
  "sem-nome": {
    tipo: "elemento-sem-nome",
    descricao: (nome) =>
      nome.startsWith("<a")
        ? "Um link não tem nenhum texto"
        : nome.startsWith("<button")
          ? "Um botão não tem nenhum texto"
          : nome.startsWith("<img")
            ? "Uma foto não tem descrição para leitores de tela"
            : "Um campo não diz o que digitar",
    esperado: "Cada elemento diz para que serve, também em leitores de tela",
    aconteceu: (medida) => medida || "O elemento está sem nome",
  },
  "sem-desenho": {
    tipo: "elemento-sem-nome",
    descricao: (nome) => `O botão "${nome}" aparece vazio`,
    esperado: "O botão mostra um texto ou um ícone",
    aconteceu: () => "O ícone não tem nenhum desenho",
  },
  "sem-opcoes": {
    tipo: "secao-vazia",
    descricao: () => "Uma lista de opções não tem nada para escolher",
    esperado: "A lista mostra as opções",
    aconteceu: () => "A lista abre vazia",
  },
  "sem-coluna": {
    tipo: "secao-vazia",
    descricao: () => "Uma coluna da tabela não tem título",
    esperado: "Cada coluna diz o que os números dela querem dizer",
    aconteceu: () => "A coluna tem dados, mas o título está vazio",
  },
  "sem-destino": {
    tipo: "botao-parado",
    descricao: (nome) => `O link "${nome}" não leva a lugar nenhum`,
    esperado: "O link abre uma página",
    aconteceu: () => "O link não tem endereço",
  },
};

const lerAparencia = (pagina: Page, dentro: string) =>
  // Como texto, a página recebe as duas funções de uma vez.
  pagina.evaluate<Achado[]>(
    `(${olharAparencia})(${JSON.stringify({
      contraste: REGRAS.robo.contrasteMinimo,
      letra: REGRAS.robo.letraMinima,
      menos: mapa.temConferenciaPropria,
      dentro,
    } satisfies Limites)}, ${calcularContraste})`,
  );

/** Confere a página aberta, como ela está agora. */
export async function conferirAparencia(
  execucao: Execucao,
  lugar: { pagina: string; produto: string | null },
  dentro = "body",
) {
  const { pagina } = execucao;
  const achados = await lerAparencia(pagina, dentro);
  const contados = new Set<string>();
  for (const [i, { problema, nome, medida }] of achados.entries()) {
    const { tipo, descricao, esperado, aconteceu } = RELATOS[problema];
    // Uma causa só costuma estragar vários elementos da mesma página.
    if (contados.has(problema)) continue;
    contados.add(problema);
    const iguais = achados.filter((a) => a.problema === problema);
    await execucao.registrar(
      {
        ...lugar,
        // Sem o endereço, o mesmo link em dois produtos é um problema só.
        chave: `aparencia:${problema}:${nome.replace(/ (href|src|id)="[^"]*"/g, "")}`,
        podeSerGeral: true,
        tipo,
        descricao: descricao(nome, medida),
        esperado,
        aconteceu: aconteceu(medida),
        dados:
          iguais.length > 1
            ? [
                ["Elemento", nome],
                [
                  "Também acontece em",
                  iguais
                    .slice(1, 6)
                    .map((a) => a.nome)
                    .join("; "),
                ],
              ]
            : [["Elemento", nome]],
      },
      pagina.locator(`[${MARCA}~="n${i}"]`).first(),
    );
  }
}

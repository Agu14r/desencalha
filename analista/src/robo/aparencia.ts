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
      .replace(/<\/[^>]+>$/, "")
      .slice(0, 120);
  const anotar = (e: Element, problema: Problema, medida = "") => {
    e.setAttribute("data-navigg-achado", String(achados.length));
    achados.push({ problema, nome: nomeDe(e) || etiqueta(e), medida });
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
    descricao: (nome) => `Falta o nome deste elemento: ${nome}`,
    esperado: "Quem usa leitor de tela ouve para que serve cada elemento",
    aconteceu: () => "O leitor de tela não tem o que dizer",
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
        chave: `aparencia:${problema}:${nome}`,
        podeSerGeral: true,
        tipo,
        descricao: descricao(nome, medida),
        esperado,
        aconteceu: aconteceu(medida),
        dados:
          iguais.length > 1
            ? [
                [
                  "Também acontece em",
                  iguais
                    .slice(1, 6)
                    .map((a) => a.nome)
                    .join("; "),
                ],
              ]
            : [],
      },
      pagina.locator(`[${MARCA}="${i}"]`).first(),
    );
  }
}

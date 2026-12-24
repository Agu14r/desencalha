import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  errors,
  type Browser,
  type Locator,
  type Page,
  type Response,
} from "playwright";
import { REGRAS } from "../regras.ts";
import type { Cadastro } from "./cadastro.ts";
import { protegerContexto, type Guardados } from "./seguranca.ts";
import { GRAVIDADES, type Falha, type Tecnico, type Tela } from "./tipos.ts";

export const TAMANHOS_DE_TELA = {
  computador: { width: 1280, height: 800 },
  celular: { width: 390, height: 844 },
} as const satisfies Record<Tela, { width: number; height: number }>;

export interface Teste {
  nome: string;
  /** O que aparece no pop-up durante o teste, como "Comprando no celular". */
  fazendo: string;
  /** O slug, quando o teste é de um produto só. */
  produto: string | null;
  tela: Tela;
  /** O teste só clica e lê textos, então não precisa baixar as fotos. */
  semFotos?: true;
  executar: (execucao: Execucao) => Promise<void>;
}

interface Gravacao {
  /** Só os erros que estragam a compra ganham vídeo. Os outros, uma foto. */
  comVideo: boolean;
  /** A chave da falha que o vídeo precisa mostrar. */
  chave: string;
  pasta: string;
  arquivo: string;
}

/** A foto do erro, que aparece antes de o vídeo começar. */
export const capaDoVideo = (video: string) => video.replace(/webm$/, "jpg");

/** Uma falha como o teste a conta. Os passos, a execução já sabe. */
type Relato = Omit<Falha, "tecnico"> &
  Omit<Tecnico, "passos" | "dados"> &
  Partial<Pick<Tecnico, "dados">>;

/** Interrompe o teste assim que o vídeo mostra o que precisava. */
class FimDaGravacao extends Error {}

interface ErroDeCodigo {
  mensagem: string;
  pilha: string;
  /** A página em que ele aconteceu. */
  caminho: string;
  /** O que o robô tinha feito até ali. */
  passos: string[];
}

/** Uma tentativa de um teste, com uma página só dela. */
export class Execucao {
  readonly falhas: Falha[] = [];
  readonly pagina: Page;
  readonly loja: URL;
  readonly tela: Tela;
  readonly #gravacao: Gravacao | undefined;
  readonly #passos: string[] = [];
  /** As respostas da loja com erro, como "GET /api/frete: 500". */
  readonly respostasComErro: string[] = [];
  /** Os códigos, estilos e letras que a loja não entregou. */
  readonly arquivosComErro = new Set<string>();
  /** O que a loja deveria mostrar. */
  readonly cadastro: Cadastro;
  /** Pela mensagem, para o mesmo erro contar uma vez só. */
  readonly #errosDeCodigo = new Map<string, ErroDeCodigo>();
  readonly #errosContados = new Set<string>();

  constructor(
    pagina: Page,
    loja: URL,
    tela: Tela,
    cadastro: Cadastro,
    gravacao?: Gravacao,
  ) {
    this.cadastro = cadastro;
    pagina.on("pageerror", ({ message, stack = "" }) => {
      if (this.#errosDeCodigo.has(message)) return;
      this.#errosDeCodigo.set(message, {
        mensagem: message,
        pilha: stack,
        caminho: new URL(pagina.url()).pathname,
        passos: [...this.#passos],
      });
    });
    this.pagina = pagina;
    this.loja = loja;
    this.tela = tela;
    this.#gravacao = gravacao;
    pagina.on("response", (resposta) => {
      if (resposta.status() < 400) return;
      if (new URL(resposta.url()).origin !== loja.origin) return;
      this.respostasComErro.push(this.descreverResposta(resposta));
      const tipo = resposta.request().resourceType();
      if (["script", "stylesheet", "font"].includes(tipo))
        this.arquivosComErro.add(new URL(resposta.url()).pathname);
    });
  }

  /** Os erros de JavaScript que ainda não foram contados. */
  novosErrosDeCodigo(): ErroDeCodigo[] {
    const novos = [...this.#errosDeCodigo.values()].filter(
      ({ mensagem }) => !this.#errosContados.has(mensagem),
    );
    for (const { mensagem } of novos) this.#errosContados.add(mensagem);
    return novos;
  }

  descreverResposta(resposta: Response): string {
    const { pathname, search } = new URL(resposta.url());
    const nome = `${resposta.status()} ${resposta.statusText()}`.trim();
    return `${resposta.request().method()} ${pathname}${search}: ${nome}`;
  }

  /** Anota o que o robô fez, para alguém repetir. */
  passo(texto: string) {
    this.#passos.push(texto);
  }

  get ultimoPasso(): string {
    return this.#passos.at(-1) ?? "";
  }

  /** Abre uma página. O passo pode contar o que levou até ela. */
  abrir(caminho: string, passo = `Abrir ${caminho}`) {
    this.passo(this.#passos.length === 0 ? `${passo} no ${this.tela}` : passo);
    return this.pagina.goto(new URL(caminho, this.loja).href);
  }

  /** Anota uma falha. Durante a gravação, também a mostra no vídeo. */
  async registrar(
    { esperado, aconteceu, dados = [], ...falha }: Relato,
    onde?: Locator,
  ) {
    const alvo = falha.alvo ?? (await onde?.evaluate(seletorDe));
    const outras = [...new Set(this.respostasComErro)].filter(
      (resposta) => !dados.some(([, valor]) => valor.includes(resposta)),
    );
    this.falhas.push({
      ...falha,
      ...(alvo && { alvo }),
      tecnico: {
        passos: [...this.#passos],
        esperado,
        aconteceu,
        dados: [
          ...dados,
          ...outras
            .slice(0, 3)
            .map((r): [string, string] => ["Outra resposta com erro", r]),
        ],
      },
    });
    if (falha.chave !== this.#gravacao?.chave) return;

    if (onde && (await onde.isVisible())) {
      // O erro fica logo acima da legenda, a parte que o pop-up mostra.
      await onde.evaluate((elemento) => {
        const { style } = elemento as HTMLElement;
        style.outline = "4px solid #d4351c";
        style.scrollMarginBottom = "80px";
        elemento.scrollIntoView({ block: "end" });
      });
    }
    await this.pagina.evaluate((texto) => {
      const legenda = document.createElement("div");
      legenda.textContent = texto;
      legenda.style.cssText =
        "position:fixed;inset:auto 0 0;z-index:9999;padding:14px 20px;background:#d4351c;color:#fff;font:600 17px/1.35 system-ui,sans-serif";
      document.body.append(legenda);
    }, falha.descricao);
    await this.pagina.screenshot({
      path: join(this.#gravacao.pasta, capaDoVideo(this.#gravacao.arquivo)),
      type: "jpeg",
      quality: 70,
      // Pula para o fim das animações, para nada sair meio apagado.
      animations: "disabled",
    });
    if (this.#gravacao.comVideo) await this.pagina.waitForTimeout(2000);
    throw new FimDaGravacao();
  }
}

/** O caminho até o elemento, para achá-lo de novo. Roda dentro da página. */
function seletorDe(elemento: Element): string {
  const partes: string[] = [];
  let atual: Element | null = elemento;
  while (atual && atual !== document.body) {
    const nome = atual.localName;
    const iguais = [...(atual.parentElement?.children ?? [])].filter(
      (irmao) => irmao.localName === nome,
    );
    partes.unshift(`${nome}:nth-of-type(${iguais.indexOf(atual) + 1})`);
    atual = atual.parentElement;
  }
  return ["body", ...partes].join(" > ");
}

/** Espera algo aparecer. Diz `false`, em vez de falhar, se não aparecer. */
export const apareceu = (
  alvo: Locator,
  espera: number = REGRAS.robo.esperaEmMilissegundos,
) =>
  alvo
    .waitFor({ state: "visible", timeout: espera })
    .then(() => true)
    .catch(() => false);

export type Tentativa =
  { concluida: true; falhas: Falha[] } | { concluida: false; motivo: string };

/** A página abriu, mas algo nela não respondeu. Um cliente também pararia ali. */
const travou = (erro: unknown) =>
  erro instanceof errors.TimeoutError &&
  !/^page\.(goto|reload)/.test(erro.message);

/** Conta onde o robô parou. Diz se a gravação mostrou o momento. */
async function contarTravamento(execucao: Execucao, teste: Teste) {
  // Um erro grave já contado costuma ser o motivo de ele ter parado.
  if (execucao.falhas.some(({ tipo }) => GRAVIDADES[tipo] === "grave"))
    return false;
  const passo = execucao.ultimoPasso;
  const { pathname, search } = new URL(execucao.pagina.url());
  const comprando = teste.nome.startsWith("produto ");
  try {
    await execucao.registrar({
      chave: `travou:${teste.produto}:${passo.replace(/ no (computador|celular)$/, "")}`,
      tipo: comprando ? "compra-travada" : "passo-travado",
      descricao: `A página para de responder depois de: ${passo}`,
      esperado: "A página responde, e dá para continuar",
      aconteceu: `O robô esperou ${REGRAS.robo.esperaEmMilissegundos / 1000} segundos e não conseguiu seguir`,
      pagina: pathname + search,
      produto: teste.produto,
    });
  } catch (erro) {
    if (!(erro instanceof FimDaGravacao)) throw erro;
    return true;
  }
  return false;
}

/** Roda o teste uma vez, em uma janela nova, sem cookies de outros testes. */
export async function tentar(
  navegador: Browser,
  loja: URL,
  teste: Teste,
  guardados: Guardados,
  cadastro: Cadastro,
  gravacao?: Gravacao,
): Promise<Tentativa> {
  const tamanho = TAMANHOS_DE_TELA[teste.tela];
  if (gravacao) await mkdir(gravacao.pasta, { recursive: true });
  const contexto = await navegador.newContext({
    viewport: tamanho,
    hasTouch: teste.tela === "celular",
    locale: "pt-BR",
    // Assim ele não espera cada animação terminar. No vídeo, elas aparecem.
    reducedMotion: gravacao ? "no-preference" : "reduce",
    ...(gravacao?.comVideo && {
      recordVideo: { dir: gravacao.pasta, size: tamanho },
    }),
  });
  contexto.setDefaultTimeout(REGRAS.robo.esperaEmMilissegundos);
  contexto.setDefaultNavigationTimeout(REGRAS.robo.esperaEmMilissegundos * 3);

  let video: string | undefined;
  let resultado: Tentativa;
  let mostrou = false;
  try {
    // A prova do erro precisa mostrar a página como ela é.
    await protegerContexto(
      contexto,
      loja,
      !gravacao && !!teste.semFotos,
      guardados,
    );
    const pagina = await contexto.newPage();
    video = await pagina.video()?.path();
    const execucao = new Execucao(pagina, loja, teste.tela, cadastro, gravacao);
    try {
      await teste.executar(execucao);
    } catch (erro) {
      if (erro instanceof FimDaGravacao) mostrou = true;
      else if (travou(erro)) mostrou = await contarTravamento(execucao, teste);
      else throw erro;
    }
    resultado = { concluida: true, falhas: execucao.falhas };
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : String(erro);
    resultado = {
      concluida: false,
      motivo: /Timeout/.test(motivo)
        ? "a página demorou demais para abrir"
        : (motivo.split("\n")[0] ?? motivo),
    };
  } finally {
    // O que ainda estava baixando não importa mais.
    await contexto.unrouteAll({ behavior: "ignoreErrors" });
    // O vídeo só fica pronto depois que a janela fecha.
    await contexto.close();
  }
  if (gravacao && video) {
    // Um vídeo que não mostra a falha não prova nada.
    if (mostrou) await rename(video, join(gravacao.pasta, gravacao.arquivo));
    else await rm(video, { force: true });
  }
  return resultado;
}

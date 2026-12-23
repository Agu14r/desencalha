import { chromium, type Browser } from "playwright";
import { REGRAS } from "../regras.ts";
import {
  juntarFalhas,
  julgar,
  type FalhaVista,
  type Suspeita,
} from "./confirmar.ts";
import { emParalelo } from "./em-paralelo.ts";
import { tentar, type Teste } from "./execucao.ts";
import { ehPrimeiraPaginaDeCategoria, slugDoProduto } from "./mapa.ts";
import { ARGUMENTOS_DO_NAVEGADOR, validarEndereco } from "./seguranca.ts";
import {
  inspecionar,
  testeDeBusca,
  testeDeCompra,
  testeDeLink,
  testeDePagina,
  type Link,
  type PaginaVista,
} from "./testes.ts";
import {
  GRAVIDADES,
  type ErroEncontrado,
  type Falha,
  type ResultadoDoRobo,
  type Visibilidade,
} from "./tipos.ts";

const { testesAoMesmoTempo, maximoDePaginas, tentativas } = REGRAS.robo;

/** Testa a loja inteira como um cliente faria, sem nunca concluir uma compra. */
export async function testarLoja(
  endereco: string,
  pastaDasProvas: string,
): Promise<ResultadoDoRobo> {
  const loja = validarEndereco(endereco);
  const navegador = await chromium.launch({ args: ARGUMENTOS_DO_NAVEGADOR });
  try {
    return await new Robo(navegador, loja, pastaDasProvas).testar();
  } finally {
    await navegador.close();
  }
}

class Robo {
  readonly #navegador: Browser;
  readonly #loja: URL;
  readonly #pastaDasProvas: string;
  readonly #vistas: FalhaVista[] = [];
  readonly #inconclusos = new Set<string>();

  constructor(navegador: Browser, loja: URL, pastaDasProvas: string) {
    this.#navegador = navegador;
    this.#loja = loja;
    this.#pastaDasProvas = pastaDasProvas;
  }

  async testar(): Promise<ResultadoDoRobo> {
    const paginas = await this.#percorrer();
    const abertas = paginas.filter((p) => p.status < 400);
    const produtos = abertas.flatMap(({ caminho, titulo }) => {
      const slug = slugDoProduto(caminho);
      return slug ? [{ slug, titulo }] : [];
    });

    await emParalelo(
      [
        ...abertas.map((p) => testeDePagina(p.caminho, "celular")),
        ...produtos.map((p) => testeDeBusca(p.slug, p.titulo)),
        ...produtos.map((p) => testeDeCompra(p.slug, "computador")),
        ...produtos.map((p) => testeDeCompra(p.slug, "celular")),
      ],
      testesAoMesmoTempo,
      (teste) => this.#rodar(teste),
    );

    const conferidas = await emParalelo(
      juntarFalhas(this.#vistas),
      testesAoMesmoTempo,
      (suspeita) => this.#confirmar(suspeita),
    );
    const erros = conferidas.filter((erro) => erro !== null);
    return {
      erros,
      inconclusos: [...this.#inconclusos],
      paginasTestadas: paginas.length,
      visibilidade: medirVisibilidade(
        abertas,
        produtos.map((p) => p.slug),
        erros,
      ),
    };
  }

  /** Começa na página inicial e segue todos os links, até não haver novos. */
  async #percorrer(): Promise<PaginaVista[]> {
    const vistas: PaginaVista[] = [];
    const conhecidos = new Set(["/"]);
    let proximos: { link: Link; origem: string }[] = [
      { link: { caminho: "/", texto: "" }, origem: "/" },
    ];

    while (proximos.length > 0) {
      const lote = await emParalelo(
        proximos,
        testesAoMesmoTempo,
        async ({ link, origem }) => {
          let vista: PaginaVista | undefined;
          const teste = testeDePagina(link.caminho, "computador");
          await this.#rodar({
            ...teste,
            executar: async (execucao) => {
              vista = await inspecionar(execucao, link.caminho);
            },
          });
          if (vista && vista.status >= 400) {
            await this.#rodar(testeDeLink(origem, link));
          }
          return vista;
        },
      );

      const abertas = lote.filter((vista) => vista !== undefined);
      if (vistas.length === 0 && abertas[0]?.status !== 200) {
        throw new Error(
          `A loja não respondeu em ${this.#loja.origin}. Abra-a com "npm run dev" e tente de novo.`,
        );
      }
      vistas.push(...abertas);

      proximos = [];
      for (const { caminho: origem, links } of abertas) {
        for (const link of links) {
          if (conhecidos.has(link.caminho)) continue;
          if (conhecidos.size >= maximoDePaginas) break;
          conhecidos.add(link.caminho);
          proximos.push({ link, origem });
        }
      }
    }
    return vistas;
  }

  /** Roda um teste e guarda as falhas. Se ele travar, tenta mais uma vez. */
  async #rodar(teste: Teste) {
    for (let vez = 1; vez <= 2; vez++) {
      const tentativa = await tentar(this.#navegador, this.#loja, teste);
      if (tentativa.concluida) {
        this.#vistas.push(
          ...tentativa.falhas.map((falha) => ({ falha, teste })),
        );
        return;
      }
      if (vez === 2)
        this.#inconclusos.add(`${teste.nome}: ${tentativa.motivo}`);
    }
  }

  /** Repete o teste que falhou, gravando, e só acusa se a falha se repetir. */
  async #confirmar(suspeita: Suspeita): Promise<ErroEncontrado | null> {
    const { falha, teste, telas } = suspeita;
    const arquivo = nomeDoVideo(falha);
    let vezes = 1;
    for (let vez = 2; vez <= tentativas; vez++) {
      const tentativa = await tentar(this.#navegador, this.#loja, teste, {
        chave: falha.chave,
        pasta: this.#pastaDasProvas,
        arquivo,
      });
      if (!tentativa.concluida) {
        this.#inconclusos.add(`${teste.nome}: ${tentativa.motivo}`);
      } else if (tentativa.falhas.some((f) => f.chave === falha.chave)) {
        vezes++;
      }
    }
    const situacao = julgar(falha, vezes);
    return (
      situacao && {
        ...falha,
        gravidade: GRAVIDADES[falha.tipo],
        situacao,
        telas,
        prova: arquivo,
      }
    );
  }
}

/** "tamanho:vestido-longo-verde:M" vira "tamanho-vestido-longo-verde-m.webm". */
export const nomeDoVideo = ({ chave }: Pick<Falha, "chave">) =>
  `${chave
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)}.webm`;

function medirVisibilidade(
  paginas: PaginaVista[],
  slugs: string[],
  erros: ErroEncontrado[],
): Map<string, Visibilidade> {
  const naPrimeiraPagina = new Set(
    paginas
      .filter((p) => ehPrimeiraPaginaDeCategoria(p.caminho))
      .flatMap((p) => p.links.map((link) => slugDoProduto(link.caminho))),
  );
  const foraDaBusca = new Set(
    erros.filter((e) => e.tipo === "busca-incompleta").map((e) => e.produto),
  );
  return new Map(
    slugs.map((slug) => [
      slug,
      {
        naBusca: !foraDaBusca.has(slug),
        naPrimeiraPagina: naPrimeiraPagina.has(slug),
      },
    ]),
  );
}

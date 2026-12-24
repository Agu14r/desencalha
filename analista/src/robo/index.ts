import { readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";
import { REGRAS } from "../regras.ts";
import {
  juntarEspalhados,
  juntarFalhas,
  julgar,
  type FalhaVista,
  type Suspeita,
} from "./confirmar.ts";
import {
  capaDoVideo,
  TAMANHOS_DE_TELA,
  tentar,
  type Teste,
} from "./execucao.ts";
import type { Cadastro } from "./cadastro.ts";
import { Fila } from "./fila.ts";
import { ehPrimeiraPaginaDeCategoria, mapa, slugDoProduto } from "./mapa.ts";
import {
  ARGUMENTOS_DO_NAVEGADOR,
  validarEndereco,
  type Guardados,
} from "./seguranca.ts";
import {
  testeDeBusca,
  testeDeProduto,
  testeDeLink,
  testeDeOrdem,
  testeDePagina,
  type Link,
  type PaginaVista,
} from "./testes.ts";
import {
  testeDeBotoes,
  testeDeCategoria,
  testeDeDoisProdutos,
  testeDeLimite,
  testeDoCarrinho,
} from "./testes-da-loja.ts";
import {
  testeDaBuscaGeral,
  testeDeEnderecoErrado,
  testeDeEnganos,
  testeDeFotos,
  testeSemTamanho,
} from "./testes-de-uso.ts";
import {
  GRAVIDADES,
  type Andamento,
  type ErroEncontrado,
  type Falha,
  type ResultadoDoRobo,
  type SituacaoDoProduto,
  type Visibilidade,
} from "./tipos.ts";

const { testesAoMesmoTempo, maximoDePaginas, tentativas } = REGRAS.robo;

/** Testa a loja inteira como um cliente faria, sem nunca concluir uma compra. */
export async function testarLoja(
  endereco: string,
  pastaDasProvas: string,
  cadastro: Cadastro,
  aoAvancar: (andamento: Andamento) => void = () => {},
): Promise<ResultadoDoRobo> {
  const loja = validarEndereco(endereco);
  const navegador = await chromium.launch({ args: ARGUMENTOS_DO_NAVEGADOR });
  try {
    return await new Robo(
      navegador,
      loja,
      pastaDasProvas,
      cadastro,
      aoAvancar,
    ).testar();
  } finally {
    await navegador.close();
  }
}

type Confirmacao = Omit<ErroEncontrado, "telas">;

class Robo {
  readonly #navegador: Browser;
  readonly #loja: URL;
  readonly #pastaDasProvas: string;
  readonly #cadastro: Cadastro;
  readonly #aoAvancar: (andamento: Andamento) => void;
  readonly #vistas: FalhaVista[] = [];
  readonly #inconclusos = new Set<string>();
  readonly #fila = new Fila(testesAoMesmoTempo);
  readonly #paginas: PaginaVista[] = [];
  readonly #conhecidos = new Set(["/"]);
  readonly #testes: Promise<void>[] = [];
  readonly #noComputador: Promise<void>[] = [];
  #acabouNoComputador = false;
  readonly #confirmacoes = new Map<string, Promise<Confirmacao | null>>();
  readonly #guardados: Guardados = new Map();
  readonly #inicio = performance.now();
  /** Quantos testes de cada produto faltam e quantos estão rodando. */
  readonly #contagens = new Map<string, { faltam: number; rodando: number }>();
  #andamento: Andamento = {
    etapa: "percorrendo",
    feitos: 0,
    total: null,
    segundos: 0,
    agora: null,
    produtos: {},
  };

  constructor(
    navegador: Browser,
    loja: URL,
    pastaDasProvas: string,
    cadastro: Cadastro,
    aoAvancar: (andamento: Andamento) => void,
  ) {
    this.#navegador = navegador;
    this.#loja = loja;
    this.#pastaDasProvas = pastaDasProvas;
    this.#cadastro = cadastro;
    this.#aoAvancar = aoAvancar;
  }

  /**
   * As três etapas andam juntas: enquanto ele ainda acha páginas, já testa as
   * que achou, e repete o que falhou enquanto o resto continua.
   */
  async testar(): Promise<ResultadoDoRobo> {
    this.#avisar({});
    await this.#visitar({ caminho: "/", texto: "" }, "/");
    // Pelo cadastro, e não pelos links, para nenhuma categoria ficar de fora.
    const categorias = new Set(
      [...this.#cadastro.values()].map((p) => p.categoria),
    );
    this.#testes.push(
      ...[...categorias].map((c) => this.#enfileirar(testeDeCategoria(c))),
    );
    // A palavra que mais se repete nos nomes, como "Vestido".
    const palavras = Map.groupBy(
      [...this.#cadastro.values()].map((p) => p.nome.split(" ")[0]!),
      (palavra) => palavra,
    );
    const [comum] = [...palavras].sort(([, a], [, b]) => b.length - a.length);
    if (comum) this.#testes.push(this.#enfileirar(testeDaBuscaGeral(comum[0])));
    // Nenhum link leva à busca, então ela não entra na visita.
    for (const caminho of mapa.buscasParaOlhar(comum?.[0] ?? "")) {
      this.#testes.push(
        this.#enfileirar(testeDePagina(caminho, "computador")),
        this.#enfileirar(testeDePagina(caminho, "celular")),
      );
    }
    this.#testes.push(this.#enfileirar(testeDeEnderecoErrado()));
    this.#avisar({
      etapa: "testando",
      total: this.#testes.length,
    });
    await Promise.all(this.#noComputador);
    this.#acabouNoComputador = true;
    this.#testarCompras();
    this.#confirmarProntas();
    await Promise.all(this.#testes);

    this.#avisar({ etapa: "confirmando" });
    const suspeitas = juntarFalhas(this.#vistas);
    const erros: ErroEncontrado[] = [];
    for (const { falha, telas, geral } of suspeitas) {
      const erro = await this.#confirmacoes.get(falha.chave);
      if (erro) erros.push({ ...erro, telas, ...(geral && { produto: null }) });
    }

    await this.#apagarRepeticoes();

    const abertas = this.#paginas.filter((p) => p.status < 400);
    const slugs = abertas.flatMap((p) => slugDoProduto(p.caminho) ?? []);
    const { computador, celular } = TAMANHOS_DE_TELA;
    return {
      ambiente: {
        navegador: `Chromium ${this.#navegador.version()}`,
        telas: {
          computador: `${computador.width} x ${computador.height}`,
          celular: `${celular.width} x ${celular.height}`,
        },
      },
      erros: juntarEspalhados(erros, slugs.length),
      inconclusos: [...this.#inconclusos],
      paginasTestadas: this.#paginas.length,
      visibilidade: medirVisibilidade(abertas, slugs, erros),
    };
  }

  /** Os testes do carrinho, com produtos que, sozinhos, dão para comprar. */
  #testarCompras() {
    const comErro = new Set(
      this.#vistas
        .filter(({ falha }) => !falha.podeSerGeral)
        .map(({ falha }) => falha.produto),
    );
    const temEstoque = (slug: string) => {
      const estoque = this.#cadastro.get(slug)?.estoque;
      return !!estoque && [...estoque.values()].some((n) => n > 0);
    };
    const bons = this.#paginas.flatMap(({ caminho, status }) => {
      const slug = slugDoProduto(caminho);
      const serve =
        slug && status < 400 && !comErro.has(slug) && temEstoque(slug);
      return serve ? slug : [];
    });
    const [um, outro] = bons;
    if (!um) return;
    this.#testes.push(this.#enfileirar(testeDoCarrinho(um)));
    // Com duas peças de um tamanho, dá para aumentar e diminuir.
    for (const slug of bons) {
      const estoque = [...this.#cadastro.get(slug)!.estoque];
      const farto = estoque.find(([, pecas]) => pecas > 1);
      if (!farto) continue;
      this.#testes.push(this.#enfileirar(testeDeEnganos(slug, farto[0])));
      break;
    }
    const comTamanhos = bons.find(
      (slug) => this.#cadastro.get(slug)!.estoque.size > 1,
    );
    if (comTamanhos)
      this.#testes.push(this.#enfileirar(testeSemTamanho(comTamanhos)));
    // Quanto menos peças, menos cliques até passar do limite.
    const [menor] = bons
      .flatMap((slug) =>
        [...this.#cadastro.get(slug)!.estoque].map(
          ([tamanho, pecas]) => [slug, tamanho, pecas] as const,
        ),
      )
      .filter(([, , pecas]) => pecas > 0)
      .sort(([, , a], [, , b]) => a - b);
    if (menor) this.#testes.push(this.#enfileirar(testeDeLimite(...menor)));
    if (!outro) return;
    const nomeDe = (slug: string) => this.#cadastro.get(slug)?.nome ?? slug;
    this.#testes.push(
      this.#enfileirar(testeDeDoisProdutos([um, outro], nomeDe)),
    );
  }

  async #apagarRepeticoes() {
    const nomes = await readdir(this.#pastaDasProvas).catch(() => []);
    for (const nome of nomes.filter((n) => n.startsWith("repeticao-"))) {
      await rm(join(this.#pastaDasProvas, nome), { recursive: true });
    }
  }

  #avisar(novo: Partial<Andamento>) {
    this.#andamento = {
      ...this.#andamento,
      ...novo,
      segundos: Math.round((performance.now() - this.#inicio) / 1000),
    };
    this.#aoAvancar(this.#andamento);
  }

  #marcarProduto(slug: string, situacao: SituacaoDoProduto) {
    // Um erro continua à vista até o fim.
    if (this.#andamento.produtos[slug] === "erro") return;
    this.#avisar({
      produtos: { ...this.#andamento.produtos, [slug]: situacao },
    });
  }

  /** Põe um teste na fila e conta quando ele termina. */
  async #enfileirar(teste: Teste, opcoes?: { naFrente: boolean }) {
    const { produto, fazendo } = teste;
    const contagem = produto ? this.#contagemDe(produto) : null;
    if (contagem) contagem.faltam++;
    await this.#fila.adicionar(async () => {
      this.#avisar({ agora: { produto, fazendo } });
      if (contagem) contagem.rodando++;
      if (produto) this.#marcarProduto(produto, "testando");
      await this.#rodar(teste);
    }, opcoes);
    this.#avisar({ feitos: this.#andamento.feitos + 1 });
    if (!produto || !contagem) return;
    contagem.rodando--;
    contagem.faltam--;
    if (contagem.faltam === 0) this.#marcarProduto(produto, "certo");
    else if (contagem.rodando === 0) this.#marcarProduto(produto, "visto");
  }

  #contagemDe(produto: string) {
    const contagem = this.#contagens.get(produto) ?? { faltam: 0, rodando: 0 };
    this.#contagens.set(produto, contagem);
    return contagem;
  }

  /** Abre a página, põe os testes dela na fila e segue os links novos. */
  async #visitar(link: Link, origem: string): Promise<void> {
    const vista = await this.#olhar(link.caminho);
    if (link.caminho === "/" && vista?.status !== 200) {
      throw new Error(
        `A loja não respondeu em ${this.#loja.origin}. Abra-a com "npm run abrir" e tente de novo.`,
      );
    }
    if (!vista) return;
    this.#paginas.push(vista);
    if (vista.status >= 400) {
      this.#testes.push(this.#enfileirar(testeDeLink(origem, link)));
      return;
    }

    const { caminho, titulo } = vista;
    const slug = slugDoProduto(caminho);
    // Quem busca digita o nome de verdade, mesmo que a página mostre outro.
    const nome = (slug && this.#cadastro.get(slug)?.nome) || titulo;
    const testes = slug
      ? [testeDeProduto(slug, "celular"), testeDeBusca(slug, nome)]
      : [
          testeDePagina(caminho, "celular"),
          ...(ehPrimeiraPaginaDeCategoria(caminho)
            ? [testeDeOrdem(caminho)]
            : []),
        ];
    if (slug) testes.push(testeDeFotos(slug));
    if (slug || caminho === "/") testes.push(testeDeBotoes(caminho));
    this.#testes.push(...testes.map((teste) => this.#enfileirar(teste)));

    const novos = vista.links.filter((novo) => {
      if (this.#conhecidos.has(novo.caminho)) return false;
      if (this.#conhecidos.size >= maximoDePaginas) return false;
      this.#conhecidos.add(novo.caminho);
      return true;
    });
    await Promise.all(novos.map((novo) => this.#visitar(novo, caminho)));
  }

  /**
   * O que há em uma página, vista no computador. Em um produto, o teste segue
   * para a compra, mas os links já ficam disponíveis.
   */
  #olhar(caminho: string): Promise<PaginaVista | undefined> {
    return new Promise((pronto) => {
      const slug = slugDoProduto(caminho);
      const teste = slug
        ? testeDeProduto(slug, "computador", pronto)
        : testeDePagina(caminho, "computador", pronto);
      // Quanto antes ele conhece a loja, antes sabe quanto falta.
      const fim = this.#enfileirar(teste, { naFrente: true });
      this.#testes.push(fim);
      this.#noComputador.push(fim);
      // Se o teste travar antes de olhar a página, não há o que seguir.
      void fim.then(() => pronto(undefined));
    });
  }

  /** Roda um teste e guarda as falhas. Se ele travar, tenta mais uma vez. */
  async #rodar(teste: Teste) {
    for (let vez = 1; vez <= 2; vez++) {
      const tentativa = await tentar(
        this.#navegador,
        this.#loja,
        teste,
        this.#guardados,
        this.#cadastro,
      );
      if (tentativa.concluida) {
        this.#vistas.push(
          ...tentativa.falhas.map((falha) => ({ falha, teste })),
        );
        for (const { produto } of tentativa.falhas) {
          if (produto) this.#marcarProduto(produto, "erro");
        }
        this.#confirmarProntas();
        return;
      }
      if (vez === 2)
        this.#inconclusos.add(`${teste.nome}: ${tentativa.motivo}`);
    }
  }

  /**
   * Põe na fila a repetição do que já falhou. Antes, espera os testes no
   * computador: a mesma falha pode aparecer em um lugar melhor para mostrar.
   */
  #confirmarProntas() {
    if (!this.#acabouNoComputador) return;
    for (const suspeita of juntarFalhas(this.#vistas))
      this.#confirmar(suspeita);
  }

  #confirmar(suspeita: Suspeita) {
    const { chave } = suspeita.falha;
    if (this.#confirmacoes.has(chave)) return;
    this.#confirmacoes.set(chave, this.#repetir(suspeita));
  }

  /** Repete o teste que falhou, gravando, e só acusa se a falha se repetir. */
  async #repetir({ falha, teste }: Suspeita): Promise<Confirmacao | null> {
    const gravidade = GRAVIDADES[falha.tipo];
    const comVideo = gravidade === "grave";
    const arquivo = nomeDaProva(falha, comVideo ? "webm" : "jpg");
    // As repetições andam lado a lado, cada uma gravando na sua pasta.
    const pastas = Array.from({ length: tentativas - 1 }, (_, i) =>
      join(this.#pastaDasProvas, `repeticao-${i + 1}`),
    );
    const repetidas = await Promise.all(
      pastas.map(async (pasta) => {
        const gravacao = { chave: falha.chave, pasta, arquivo, comVideo };
        const tentativa = await this.#fila.adicionar(() => {
          const { produto } = falha;
          this.#avisar({
            agora: { produto, fazendo: "Repetindo o que falhou" },
          });
          return tentar(
            this.#navegador,
            this.#loja,
            teste,
            this.#guardados,
            this.#cadastro,
            gravacao,
          );
        });
        if (!tentativa.concluida) {
          this.#inconclusos.add(`${teste.nome}: ${tentativa.motivo}`);
          return [];
        }
        const falhou = tentativa.falhas.some((f) => f.chave === falha.chave);
        return falhou ? [pasta] : [];
      }),
    );
    const comProva = repetidas.flat();
    const vezes = 1 + comProva.length;
    if (comProva[0]) {
      for (const nome of new Set([arquivo, capaDoVideo(arquivo)])) {
        await rename(join(comProva[0], nome), join(this.#pastaDasProvas, nome));
      }
    }
    const situacao = julgar(falha, vezes);
    return (
      situacao && {
        ...falha,
        gravidade,
        situacao,
        vezes,
        prova: arquivo,
      }
    );
  }
}

/** "tamanho:vestido-longo-verde:M" vira "tamanho-vestido-longo-verde-m.webm". */
export const nomeDaProva = (
  { chave }: Pick<Falha, "chave">,
  extensao: "webm" | "jpg",
) =>
  `${chave
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)}.${extensao}`;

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

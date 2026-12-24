// Onde ficam as coisas na loja. Para testar outra loja, é aqui que se mexe.
import type { Locator, Page, Request } from "playwright";

export const mapa = {
  caminhoDoPagamento: "/pagamento",
  caminhoDoCarrinho: "/carrinho",
  caminhoDaBusca: "/busca",
  caminhoDaCategoria: (slug: string) => `/categoria/${slug}`,
  cepDeTeste: "01310-100",
  /** Um de cada região, além do que é usado nas compras. */
  cepsDasRegioes: [
    ["Rio de Janeiro", "20040-002"],
    ["Salvador", "40020-000"],
    ["Manaus", "69010-001"],
    ["Brasília", "70040-010"],
    ["Porto Alegre", "90010-150"],
  ] as const,

  titulo: (p: Page) => p.getByRole("heading", { level: 1 }),
  // Só o produto da página, sem as sugestões que vêm depois dele.
  produto: (p: Page) => p.locator("main article").first(),
  tamanhos: (p: Page) => p.getByRole("radio"),
  tamanhoEscolhido: (p: Page) => p.getByRole("radio", { checked: true }),
  opcaoDeTamanho: (p: Page, nome: string) =>
    p.getByRole("radio", { name: nome, exact: true }),
  // Pelo texto, e não pela função, para achar o botão mesmo quando escondido.
  botaoDeComprar: (p: Page) =>
    p.locator("button", { hasText: "Adicionar ao carrinho" }),
  carrinhoComItem: (p: Page) =>
    p.getByRole("link", { name: /^Carrinho \([1-9]\d*\)$/ }),
  carrinhoCom: (p: Page, quantos: number) =>
    p.getByRole("link", { name: `Carrinho (${quantos})`, exact: true }),
  linkDoProduto: (p: Page, slug: string) =>
    p.locator(`main a[href="/produto/${slug}"]`).first(),
  produtosDaLista: (p: Page) => p.locator('main a[href^="/produto/"]'),
  campoDeCep: (p: Page) => p.getByLabel("CEP de entrega"),
  calcularFrete: (p: Page) => p.getByRole("button", { name: "Calcular" }),
  irParaPagamento: (p: Page) =>
    p.getByRole("link", { name: "Ir para o pagamento" }),
  // O que o robô lê para conferir a compra.
  preco: (p: Page) => p.locator("main article .produto-preco"),
  fotoPrincipal: (p: Page) => p.locator("main article .galeria-lupa img"),
  miniaturas: (p: Page) => p.locator("main article .galeria-miniaturas button"),
  /** As setas da galeria: a que avança e a que volta. */
  setasDaGaleria: (p: Page) => [
    p.getByRole("button", { name: "Próxima foto" }),
    p.getByRole("button", { name: "Foto anterior" }),
  ],
  categoriaDoProduto: (p: Page) =>
    p.locator('main article a[href^="/categoria/"]'),
  medidas: (p: Page) => p.locator("main article table"),
  selo: /esgotado/i,
  remover: (linha: Locator) => linha.getByRole("button", { name: /^Remover/ }),
  linhaDoCarrinho: (p: Page, slug: string) =>
    p.locator("main li", { has: p.locator(`a[href="/produto/${slug}"]`) }),
  quantidade: (linha: Locator) => linha.locator("output"),
  aumentar: (linha: Locator) => linha.getByRole("button", { name: "Aumentar" }),
  diminuir: (linha: Locator) => linha.getByRole("button", { name: "Diminuir" }),
  areaDaConfirmacao: ".adicionado",
  /** O que a página diz depois de pôr um produto no carrinho. */
  confirmacao: (p: Page) => p.locator(mapa.areaDaConfirmacao),
  /** O que o aviso diz, além de mostrar o produto. */
  tituloDaConfirmacao: /adicionad/i,
  avisoDeErro: (p: Page) =>
    p.locator("main [aria-live] .aviso, main [role=alert]").first(),
  itensDoPagamento: (p: Page) => p.locator("main dl > div"),
  frete: (p: Page) => p.getByRole("region", { name: "Frete" }),
  resumoDoPagamento: (p: Page) => p.locator("main dl"),
  nomes: {
    tamanho: /tamanho (\S+)/i,
    frete: /Frete, em até \d+ dias? úte?is/,
    prazo: /Frete, em até (\d+)/,
    totalDosProdutos: /Total dos produtos/,
    itemDoPagamento: /^\s*(\d+) × (.+?)(?:, tamanho (\S+))?\s*$/m,
    totalDoCarrinho: /Total com frete/,
    totalDoPagamento: /Total(?=\s*R\$)/,
  },
  // Os botões que os testes gerais apertam. Os da compra têm testes próprios.
  botoes: (p: Page) =>
    p
      .getByRole("button", { disabled: false })
      .filter({ hasNotText: /Adicionar ao carrinho|Finalizar pedido/ })
      // O que já está escolhido não muda mesmo.
      .and(p.locator(':not([aria-pressed="true"])')),

  // As listas de produtos.
  ordenar: (p: Page) => p.getByLabel("Ordenar por"),
  jaOrdenou: (url: URL) => url.searchParams.has("ordem"),
  cartoes: (p: Page) => p.locator("main a.cartao"),
  paginas: (p: Page) =>
    p.getByRole("navigation", { name: "Páginas" }).getByRole("link"),
  segundaPagina: (p: Page) =>
    p.getByRole("link", { name: "Página 2", exact: true }),

  contagem: /(\d+) produtos?\b/,
  semResultado: /nenhum|não encontr|não ach/i,
  palavraQueNaoExiste: "xyzqwk",
  /** Vazia, com resultados e sem nenhum. */
  buscasParaOlhar: (palavra: string) => [
    "/busca",
    `/busca?q=${encodeURIComponent(palavra)}`,
    "/busca?q=xyzqwk",
  ],
  enderecosErrados: ["/produto/nao-existe-mesmo", "/categoria/nao-existe"],
  /** O que as conferências do produto já olham, com o nome dele no aviso. */
  temConferenciaPropria:
    "main article h1, main article .produto-preco, main article form button[type=submit]",

  // O que o cliente usa para se achar na loja.
  botaoDoMenu: (p: Page) => p.getByRole("button", { name: /menu/i }),
  essenciais: (p: Page): [nome: string, alvo: Locator][] => [
    ["o menu de categorias", p.locator("header nav a")],
    ["o campo de busca", p.locator("header input[type=search]")],
    ["o carrinho", p.locator('header a[href="/carrinho"]')],
  ],

  // O robô só confere se este botão existe. Ele nunca é clicado.
  finalizar: (p: Page) => p.getByRole("button", { name: "Finalizar pedido" }),
  busca: (p: Page) => p.getByRole("searchbox"),
};

/**
 * O Next.js adianta páginas que o cliente talvez abra. O robô abre todas por
 * conta própria, então isso só ocuparia a loja.
 */
export const ehPaginaAdiantada = (pedido: Request): boolean =>
  "next-router-prefetch" in pedido.headers();

/** "/produto/vestido-azul" vira "vestido-azul". */
export const slugDoProduto = (caminho: string): string | null =>
  /^\/produto\/([^/?#]+)$/.exec(caminho)?.[1] ?? null;

/** Só a primeira página da categoria, sem "?pagina=2". */
export const ehPrimeiraPaginaDeCategoria = (caminho: string): boolean =>
  /^\/categoria\/[^/?#]+$/.test(caminho);

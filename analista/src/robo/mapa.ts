// Onde ficam as coisas na loja. Para testar outra loja, é aqui que se mexe.
import type { Page } from "playwright";

export const mapa = {
  caminhoDoPagamento: "/pagamento",
  caminhoDoCarrinho: "/carrinho",
  cepDeTeste: "01310-100",

  titulo: (p: Page) => p.getByRole("heading", { level: 1 }),
  // Só o produto da página, sem as sugestões que vêm depois dele.
  produto: (p: Page) => p.locator("main article").first(),
  tamanhos: (p: Page) => p.getByRole("radio"),
  // Pelo texto, e não pela função, para achar o botão mesmo quando escondido.
  botaoDeComprar: (p: Page) =>
    p.locator("button", { hasText: "Adicionar ao carrinho" }),
  carrinhoComItem: (p: Page) =>
    p.getByRole("link", { name: /^Carrinho \([1-9]\d*\)$/ }),
  linkDoProduto: (p: Page, slug: string) =>
    p.locator(`main a[href="/produto/${slug}"]`).first(),
  campoDeCep: (p: Page) => p.getByLabel("CEP de entrega"),
  calcularFrete: (p: Page) => p.getByRole("button", { name: "Calcular" }),
  irParaPagamento: (p: Page) =>
    p.getByRole("link", { name: "Ir para o pagamento" }),
  // O robô só confere se este botão existe. Ele nunca é clicado.
  finalizar: (p: Page) => p.getByRole("button", { name: "Finalizar pedido" }),
  busca: (p: Page) => p.getByRole("searchbox"),
};

/** "/produto/vestido-azul" vira "vestido-azul". */
export const slugDoProduto = (caminho: string): string | null =>
  /^\/produto\/([^/?#]+)$/.exec(caminho)?.[1] ?? null;

/** Só a primeira página da categoria, sem "?pagina=2". */
export const ehPrimeiraPaginaDeCategoria = (caminho: string): boolean =>
  /^\/categoria\/[^/?#]+$/.test(caminho);

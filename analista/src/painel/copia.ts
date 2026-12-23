// Transforma as páginas da loja em uma cópia que funciona sem servidor.

/** Páginas que só fazem sentido com a loja de verdade. */
const SO_COM_SERVIDOR =
  /^\/(?:busca|pagamento|pedido-recebido|api|_next\/image)/;

/**
 * Um arquivo não entende "?pagina=2". Na cópia, isso vira uma pasta,
 * "/pagina-2".
 */
const semPergunta = (html: string) =>
  html.replace(/\?pagina=(\d+)/g, "/pagina-$1");
export const comPergunta = (caminho: string) =>
  caminho.replace(/\/pagina-(\d+)$/, "?pagina=$1");

/** Os endereços da própria loja que a página usa, sem o que vem depois do "?". */
export function lerEnderecos(html: string): string[] {
  const enderecos = [
    ...semPergunta(html).matchAll(/(?:href|src)="(\/[^"#?]*)/g),
  ].map((achado) => achado[1]!);
  return [...new Set(enderecos)].filter(
    (e) =>
      !e.startsWith("//") && !e.endsWith(".js") && !SO_COM_SERVIDOR.test(e),
  );
}

/** Os arquivos que um CSS usa, como as letras. Eles não aparecem no HTML. */
export const lerEnderecosDoCss = (css: string, caminho: string): string[] =>
  [...css.matchAll(/url\(["']?(?!data:)([^"')]+)/g)].map(
    (achado) => new URL(achado[1]!, new URL(caminho, "http://loja")).pathname,
  );

const AVISO = `<p style="margin:0;padding:.7rem 1.25rem;background:#0f2a3d;color:#fff;text-align:center">Cópia parada da loja de demonstração. Navegue pelos produtos e converse com o robô no canto da tela.</p>`;

// Sem servidor, enviar um formulário daria erro.
const SEM_ENVIO = `<script>addEventListener("submit",(e)=>e.preventDefault())</script>`;

export function arrumarPagina(html: string, base: string): string {
  return semPergunta(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<link\b[^>]*\bas="script"[^>]*>/g, "")
    .replace(/\b(href|src|action)="\/(?!\/)/g, `$1="${base}/`)
    .replace(/<body[^>]*>/, (corpo) => corpo + AVISO)
    .replace(
      "</body>",
      `${SEM_ENVIO}<script src="${base}/robo.js" data-exemplo="painel/" data-base="${base}"></script></body>`,
    );
}

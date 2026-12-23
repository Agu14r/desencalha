import type { BrowserContext, Request } from "playwright";
import { ehPaginaAdiantada, mapa } from "./mapa.ts";

const SERVIDORES_PERMITIDOS = ["localhost", "127.0.0.1"];

/** Impede o navegador de achar qualquer servidor que não seja este computador. */
export const ARGUMENTOS_DO_NAVEGADOR = [
  `--host-resolver-rules=MAP * ~NOTFOUND , ${SERVIDORES_PERMITIDOS.map((s) => `EXCLUDE ${s}`).join(" , ")}`,
];

/** O robô só testa a loja falsa, que roda neste computador. */
export function validarEndereco(texto: string): URL {
  const endereco = URL.parse(texto);
  if (
    !endereco ||
    endereco.protocol !== "http:" ||
    !SERVIDORES_PERMITIDOS.includes(endereco.hostname)
  ) {
    throw new Error(
      `O robô só acessa a loja falsa, neste computador. Endereço recusado: ${texto}`,
    );
  }
  return endereco;
}

const finalizaPedido = (pedido: Request) =>
  pedido.method() !== "GET" &&
  new URL(pedido.url()).pathname === mapa.caminhoDoPagamento;

/**
 * Os arquivos que a loja marca como permanentes. Cada teste começa em um
 * navegador limpo, e sem isto baixaria todos de novo.
 */
export type Guardados = Map<
  string,
  /** Vazio quando o arquivo não é permanente. */
  { status: number; headers: Record<string, string>; body: Buffer } | null
>;

/**
 * Corta tudo que sai da loja e qualquer envio na tela de pagamento. O robô não
 * clica em "Finalizar pedido", e isto garante que nem um engano compraria algo.
 * Sem fotos nem letras, os testes que só clicam terminam bem antes.
 */
export async function protegerContexto(
  contexto: BrowserContext,
  loja: URL,
  semFotos: boolean,
  guardados: Guardados,
) {
  await contexto.route("**/*", async (rota) => {
    const pedido = rota.request();
    const foraDaLoja = new URL(pedido.url()).origin !== loja.origin;
    const dispensada =
      ehPaginaAdiantada(pedido) ||
      (semFotos && ["image", "font"].includes(pedido.resourceType()));
    if (foraDaLoja || dispensada || finalizaPedido(pedido)) {
      return rota.abort();
    }
    if (!["script", "stylesheet"].includes(pedido.resourceType())) {
      return rota.continue();
    }
    const guardado = guardados.get(pedido.url());
    if (guardado) return rota.fulfill(guardado);
    if (guardado === null) return rota.continue();
    const resposta = await rota.fetch();
    const headers = resposta.headers();
    const body = await resposta.body();
    const permanente = headers["cache-control"]?.includes("immutable");
    guardados.set(
      pedido.url(),
      permanente ? { status: resposta.status(), headers, body } : null,
    );
    return rota.fulfill({ response: resposta, body });
  });
}

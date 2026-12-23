import type { BrowserContext, Request } from "playwright";
import { mapa } from "./mapa.ts";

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
 * Corta tudo que sai da loja e qualquer envio na tela de pagamento. O robô não
 * clica em "Finalizar pedido", e isto garante que nem um engano compraria algo.
 */
export async function protegerContexto(contexto: BrowserContext, loja: URL) {
  await contexto.route("**/*", (rota) => {
    const pedido = rota.request();
    const foraDaLoja = new URL(pedido.url()).origin !== loja.origin;
    return foraDaLoja || finalizaPedido(pedido)
      ? rota.abort()
      : rota.continue();
  });
}

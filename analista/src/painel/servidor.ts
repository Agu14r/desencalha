// O servidor que liga a loja ao analista. O pop-up pede os resultados e manda
// testar por aqui. Só atende este computador.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { extname, join } from "node:path";
import type { PrismaClient } from "@desencalha/banco";
import { acharUltimaPasta, analisar, ARQUIVO_DA_FONTE } from "../analisar.ts";
import type { Andamento } from "../robo/tipos.ts";

const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
};
// Só arquivos que o analista cria, sem "..", para ninguém sair da pasta.
const ARQUIVO_DE_ANALISE =
  /^\/analises\/([\d-]+-analise-\d+)\/((?:provas\/)?[a-z0-9-]+\.(?:html|json|jpg|webm|woff2))?$/;

interface Opcoes {
  banco: PrismaClient;
  loja: string;
  pastaDosRelatorios: string;
  chave: string;
  /** Trocável nos testes, para não abrir um navegador. */
  rodarAnalise?: typeof analisar;
}

/**
 * A chave que mostra o robô só para quem vende. Fica guardada, para o link
 * continuar valendo depois de reiniciar.
 */
export async function lerChave(pasta: string): Promise<string> {
  const arquivo = join(pasta, ".chave");
  try {
    return (await readFile(arquivo, "utf8")).trim();
  } catch {
    const chave = randomBytes(24).toString("base64url");
    await mkdir(pasta, { recursive: true });
    await writeFile(arquivo, chave, { mode: 0o600 });
    return chave;
  }
}

export function criarServidor({
  banco,
  loja,
  pastaDosRelatorios,
  chave,
  rodarAnalise = analisar,
}: Opcoes) {
  const origemDaLoja = new URL(loja).origin;
  const chaveEsperada = Buffer.from(`Bearer ${chave}`);
  let andamento: Andamento | null = null;
  let falha: string | null = null;

  const temChave = (pedido: IncomingMessage) => {
    const recebida = Buffer.from(pedido.headers.authorization ?? "");
    return (
      recebida.length === chaveEsperada.length &&
      timingSafeEqual(recebida, chaveEsperada)
    );
  };

  const ultimaAnalise = async () => {
    const pasta = await acharUltimaPasta(pastaDosRelatorios);
    return pasta && `/analises/${pasta}/`;
  };

  function comecar() {
    andamento = {
      etapa: "percorrendo",
      feitos: 0,
      total: null,
      segundos: 0,
      agora: null,
      produtos: {},
    };
    falha = null;
    rodarAnalise({
      banco,
      loja,
      pastaDosRelatorios,
      aoAvancar: (novo) => {
        andamento = novo;
      },
    })
      .catch((erro: unknown) => {
        console.error(erro);
        falha = erro instanceof Error ? erro.message : String(erro);
      })
      .finally(() => {
        andamento = null;
      });
  }

  async function atender(pedido: IncomingMessage, resposta: ServerResponse) {
    const { pathname } = new URL(pedido.url ?? "/", "http://localhost");
    const responder = (codigo: number, corpo: unknown) => {
      resposta.writeHead(codigo, { "Content-Type": TIPOS[".json"] });
      resposta.end(JSON.stringify(corpo));
    };
    const enviar = async (arquivo: string | URL, tipo: string) => {
      const conteudo = await readFile(arquivo).catch(() => null);
      if (!conteudo) return responder(404, { erro: "Não encontrado." });
      resposta.writeHead(200, { "Content-Type": TIPOS[tipo] });
      resposta.end(conteudo);
    };
    const irPara = (endereco: string) => {
      resposta.writeHead(302, { Location: endereco });
      resposta.end();
    };

    resposta.setHeader("Cache-Control", "no-store");
    resposta.setHeader("X-Content-Type-Options", "nosniff");
    // Um site de fora pode apontar o próprio nome para este computador. O nome
    // no pedido denuncia.
    const nome = (pedido.headers.host ?? "").replace(/:\d+$/, "");
    if (nome !== "localhost" && nome !== "127.0.0.1") {
      return responder(403, { erro: "Endereço recusado." });
    }

    if (pathname.startsWith("/api/")) {
      resposta.setHeader("Access-Control-Allow-Origin", origemDaLoja);
      resposta.setHeader("Access-Control-Allow-Headers", "Authorization");
      resposta.setHeader("Vary", "Origin");
      if (pedido.method === "OPTIONS") {
        resposta.writeHead(204);
        resposta.end();
        return;
      }
      if (!temChave(pedido)) return responder(401, { erro: "Chave errada." });
      if (pathname === "/api/estado" && pedido.method === "GET") {
        return responder(200, {
          andamento,
          falha,
          ultima: await ultimaAnalise(),
        });
      }
      if (pathname === "/api/analises" && pedido.method === "POST") {
        if (andamento) return responder(409, { erro: "Já estou testando." });
        comecar();
        return responder(202, { andamento });
      }
      return responder(404, { erro: "Não encontrado." });
    }

    if (pedido.method !== "GET" && pedido.method !== "HEAD") {
      return responder(405, { erro: "Método não aceito." });
    }
    if (pathname === "/") return irPara((await ultimaAnalise()) ?? "/abrir");
    // Abre a loja com a chave: é assim que o robô aparece para quem vende.
    if (pathname === "/abrir") return irPara(`${loja}/#desencalha=${chave}`);
    if (pathname === "/robo.js") {
      return enviar(new URL("navegador/robo.js", import.meta.url), ".js");
    }
    if (pathname === "/fonte.woff2") {
      // Fontes pedidas por outro endereço precisam desta permissão.
      resposta.setHeader("Access-Control-Allow-Origin", origemDaLoja);
      return enviar(ARQUIVO_DA_FONTE, ".woff2");
    }
    const [, pasta, arquivo = "index.html"] =
      ARQUIVO_DE_ANALISE.exec(pathname) ?? [];
    if (pasta) {
      if (arquivo === "painel.json") {
        resposta.setHeader("Access-Control-Allow-Origin", origemDaLoja);
      }
      return enviar(join(pastaDosRelatorios, pasta, arquivo), extname(arquivo));
    }
    return responder(404, { erro: "Não encontrado." });
  }

  return createServer((pedido, resposta) => {
    atender(pedido, resposta).catch((erro: unknown) => {
      console.error(erro);
      if (!resposta.headersSent) resposta.writeHead(500);
      resposta.end();
    });
  });
}

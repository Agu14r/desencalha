// O comando "npm run exemplo": monta o site que vai para a internet, com uma
// cópia parada da loja, o robô e o painel da última análise.
//
// Uso: node src/exemplo.ts <pasta de saída> <endereço base, como "/desencalha">
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  acharUltimaPasta,
  ARQUIVO_DA_FONTE,
  PASTA_DOS_RELATORIOS,
} from "./analisar.ts";
import {
  arrumarPagina,
  comPergunta,
  lerEnderecos,
  lerEnderecosDoCss,
} from "./painel/copia.ts";
import type { Painel } from "./painel/dados.ts";

const [saida, base = ""] = process.argv.slice(2);
if (!saida) throw new Error("Diga em que pasta montar o exemplo.");
const loja = process.env.LOJA_URL || "http://localhost:3000";

const ultima = await acharUltimaPasta(PASTA_DOS_RELATORIOS);
if (!ultima) throw new Error('Rode "npm run analisar" antes.');

async function guardar(caminho: string, conteudo: string | Buffer) {
  const arquivo = join(saida!, caminho);
  await mkdir(dirname(arquivo), { recursive: true });
  await writeFile(arquivo, conteudo);
}

const fila = ["/"];
const conhecidos = new Set(fila);
function seguir(enderecos: string[]) {
  for (const novo of enderecos) {
    if (conhecidos.has(novo)) continue;
    conhecidos.add(novo);
    fila.push(novo);
  }
}
// A foto quebrada de propósito não aparece na loja, mas o painel usa a certa.
const { produtos }: Painel = JSON.parse(
  await readFile(join(PASTA_DOS_RELATORIOS, ultima, "painel.json"), "utf8"),
);
seguir(produtos.flatMap(({ foto }) => foto ?? []));
for (const caminho of fila) {
  const resposta = await fetch(new URL(comPergunta(caminho), loja));
  const ehPagina = resposta.headers.get("content-type")?.includes("text/html");
  if (!ehPagina) {
    if (!resposta.ok) continue;
    const arquivo = Buffer.from(await resposta.arrayBuffer());
    await guardar(caminho, arquivo);
    if (caminho.endsWith(".css")) {
      seguir(lerEnderecosDoCss(arquivo.toString(), caminho));
    }
    continue;
  }
  // O link quebrado de propósito continua quebrado na cópia.
  if (!resposta.ok) continue;
  const html = await resposta.text();
  await guardar(join(caminho, "index.html"), arrumarPagina(html, base));
  seguir(lerEnderecos(html));
}

await cp(join(PASTA_DOS_RELATORIOS, ultima), join(saida, "painel"), {
  recursive: true,
});
// Na internet, os links para a loja levam à cópia. A busca não existe nela.
const pagina = join(saida, "painel", "index.html");
const origem = new URL(loja).origin;
await writeFile(
  pagina,
  (await readFile(pagina, "utf8"))
    .replace(new RegExp(`${origem}/busca[^"#]*`, "g"), `${base}/`)
    .replaceAll(`href="${origem}"`, `href="${base}/"`)
    .replaceAll(origem, base),
);
await cp(ARQUIVO_DA_FONTE, join(saida, "fonte.woff2"));
await cp(
  fileURLToPath(new URL("painel/navegador/robo.js", import.meta.url)),
  join(saida, "robo.js"),
);
console.log(`Exemplo montado em ${saida}, com ${conhecidos.size} arquivos.`);

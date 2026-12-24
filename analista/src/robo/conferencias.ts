// O que o robô confere em uma página já aberta, sem clicar em nada.
import { emReais } from "../formatos.ts";
import { REGRAS } from "../regras.ts";
import { acharTextoEstranho } from "./cadastro.ts";
import { lerReais } from "./compra.ts";
import { medirContraste } from "./elementos.ts";
import type { Execucao } from "./execucao.ts";
import { mapa, slugDoProduto } from "./mapa.ts";

interface Lugar {
  pagina: string;
  produto: string | null;
}

/** Conta os erros de JavaScript que apareceram desde a última vez. */
export async function contarErrosDeCodigo(execucao: Execucao, lugar: Lugar) {
  for (const { mensagem, pilha, passos } of execucao.novosErrosDeCodigo()) {
    await execucao.registrar({
      ...lugar,
      chave: `codigo:${mensagem}`,
      tipo: "erro-de-codigo",
      descricao: `O código da página falhou: "${mensagem}"`,
      esperado: "A página roda sem erros de JavaScript",
      aconteceu: "Um erro que ninguém tratou apareceu no console",
      dados: [
        ["Mensagem", mensagem],
        ["Última coisa feita antes do erro", passos.at(-1) ?? ""],
        // As primeiras linhas já dizem onde foi.
        [
          "Pilha",
          pilha
            .split("\n")
            .map((linha) => linha.trim())
            .filter((linha) => linha.startsWith("at "))
            .slice(0, 3)
            .join("\n"),
        ],
      ],
    });
  }
}

/** Procura "NaN", "undefined" e parecidos no que o cliente lê. */
export async function conferirTexto(execucao: Execucao, lugar: Lugar) {
  const area = execucao.pagina.locator("body");
  const estranho = acharTextoEstranho(await area.innerText());
  if (!estranho) return;
  const achado = area.getByText(estranho).first();
  await execucao.registrar(
    {
      ...lugar,
      chave: `texto:${lugar.produto ?? lugar.pagina}`,
      tipo: "texto-estranho",
      descricao: `A página mostra "${estranho.slice(0, 80)}"`,
      esperado: "O cliente só lê textos e valores de verdade",
      aconteceu: "Faltou um dado, e o código o escreveu mesmo assim",
      dados: [["Texto", estranho.slice(0, 300)]],
    },
    // Um texto dividido em vários elementos não é achado, e fica sem marca.
    (await achado.count()) > 0 ? achado : undefined,
  );
}

/** O preço, a foto e a aparência da página do produto. */
export async function conferirProduto(
  execucao: Execucao,
  { pagina: caminho, produto: slug }: { pagina: string; produto: string },
) {
  const { pagina } = execucao;
  const comum = { pagina: caminho, produto: slug };
  const certo = execucao.cadastro.get(slug);
  const preco = mapa.preco(pagina);
  const temPreco = (await preco.count()) > 0;

  const mostrado = temPreco ? lerReais(await preco.innerText()) : null;
  if (certo && mostrado !== null && mostrado !== certo.precoCentavos) {
    await execucao.registrar(
      {
        ...comum,
        chave: `preco-na-pagina:${slug}`,
        tipo: "valor-errado",
        descricao: `A página mostra ${emReais(mostrado)}, e o preço no cadastro é ${emReais(certo.precoCentavos)}`,
        esperado: `A página mostra ${emReais(certo.precoCentavos)}`,
        aconteceu: `A página mostra ${emReais(mostrado)}`,
      },
      preco,
    );
  }

  const foto = mapa.fotoPrincipal(pagina);
  if (certo?.foto && (await foto.count()) > 0) {
    const { endereco, carregou } = await foto.evaluate((img) => ({
      endereco: new URL((img as HTMLImageElement).src).pathname,
      carregou: (img as HTMLImageElement).naturalWidth > 0,
    }));
    // Uma foto que não carrega já é contada como quebrada.
    if (carregou && endereco !== certo.foto) {
      await execucao.registrar(
        {
          ...comum,
          chave: `foto-trocada:${slug}`,
          tipo: "foto-trocada",
          descricao: "A foto principal não é a que está no cadastro",
          esperado: `A foto é ${certo.foto}`,
          aconteceu: `A foto é ${endereco}`,
        },
        foto,
      );
    }
  }

  const partes = [
    ["nome", mapa.titulo(pagina)],
    ["preço", preco],
    ["botão de comprar", mapa.botaoDeComprar(pagina)],
  ] as const;
  for (const [nome, alvo] of partes) {
    if ((await alvo.count()) !== 1 || !(await alvo.isVisible())) continue;
    const contraste = await medirContraste(alvo);
    if (contraste === null || contraste >= REGRAS.robo.contrasteMinimo)
      continue;
    await execucao.registrar(
      {
        ...comum,
        chave: `invisivel:${slug}:${nome}`,
        tipo: "texto-invisivel",
        descricao: `O ${nome} tem quase a mesma cor do fundo e não dá para ler`,
        esperado: `O contraste do ${nome} com o fundo é de pelo menos ${REGRAS.robo.contrasteMinimo} para 1`,
        aconteceu: `O contraste é de ${contraste.toFixed(1).replace(".", ",")} para 1`,
      },
      alvo,
    );
  }
}

/** O preço de cada cartão de produto, na página que estiver aberta. */
export async function conferirCartoes(execucao: Execucao, caminho: string) {
  if (execucao.cadastro.size === 0) return;
  const cartoes = mapa.cartoes(execucao.pagina);
  for (const { slug, preco } of await lerCartoes(execucao)) {
    const certo = execucao.cadastro.get(slug);
    if (!certo || preco === null || preco === certo.precoCentavos) continue;
    await execucao.registrar(
      {
        chave: `preco-na-lista:${slug}`,
        tipo: "preco-diferente",
        descricao: `A lista mostra ${emReais(preco)}, e o produto custa ${emReais(certo.precoCentavos)}`,
        esperado: `A lista mostra ${emReais(certo.precoCentavos)}, o preço do cadastro`,
        aconteceu: `A lista mostra ${emReais(preco)}`,
        pagina: caminho,
        produto: slug,
      },
      cartoes
        .and(
          execucao.pagina.locator(
            `a[href=${JSON.stringify(`/produto/${slug}`)}]`,
          ),
        )
        .first(),
    );
  }
}

export async function lerCartoes({ pagina }: Execucao) {
  const lidos = await mapa.cartoes(pagina).evaluateAll((cartoes) =>
    cartoes.map((cartao) => ({
      caminho: new URL((cartao as HTMLAnchorElement).href).pathname,
      texto: (cartao as HTMLElement).innerText,
    })),
  );
  return lidos.flatMap(({ caminho, texto }) => {
    const slug = slugDoProduto(caminho);
    return slug ? { slug, preco: lerReais(texto) } : [];
  });
}

/** O que precisa estar à mão em qualquer tela. */
export async function conferirCabecalho(execucao: Execucao, caminho: string) {
  const { pagina, tela } = execucao;
  if (await mapa.botaoDoMenu(pagina).first().isVisible()) return;
  for (const [nome, alvo] of mapa.essenciais(pagina)) {
    if (await alvo.first().isVisible()) continue;
    await execucao.registrar({
      chave: `escondido:${nome}`,
      tipo: "parte-escondida",
      descricao: `No ${tela}, o cliente não vê ${nome}`,
      esperado: `A página mostra ${nome}, ou um botão que abre o menu`,
      aconteceu:
        (await alvo.count()) > 0
          ? "Está no HTML, mas não aparece na tela"
          : "Não existe no HTML da página",
      pagina: caminho,
      produto: null,
    });
  }
}

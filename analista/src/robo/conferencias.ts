// O que o robô confere em uma página já aberta, sem clicar em nada.
import type { Locator, Page } from "playwright";
import { contar, emReais } from "../formatos.ts";
import { REGRAS } from "../regras.ts";
import {
  acharTextoEstranho,
  compararMedidas,
  juntarEspacos,
  type ProdutoDoCadastro,
} from "./cadastro.ts";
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
  for (const {
    mensagem,
    pilha,
    passos,
    caminho,
  } of execucao.novosErrosDeCodigo()) {
    await execucao.registrar({
      produto: lugar.produto,
      pagina: caminho,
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

/** Carrega todas as imagens, até as que ficam fora da tela, e lista as quebradas. */
const lerFotosQuebradas = (pagina: Page): Promise<string[]> =>
  pagina.evaluate(async () => {
    const imagens = [...document.images];
    for (const imagem of imagens) imagem.loading = "eager";
    await Promise.all(
      imagens.map(
        (imagem) =>
          imagem.complete ||
          new Promise((pronto) => {
            imagem.onload = imagem.onerror = pronto;
          }),
      ),
    );
    return imagens
      .filter((imagem) => imagem.naturalWidth === 0)
      .map((imagem) => imagem.getAttribute("src") ?? "");
  });

/** As fotos que não carregam e o que passa da largura do celular. */
export async function conferirMidia(execucao: Execucao, comum: Lugar) {
  const { pagina, tela } = execucao;
  for (const foto of await lerFotosQuebradas(pagina)) {
    await execucao.registrar(
      {
        ...comum,
        chave: `foto:${foto}`,
        tipo: "foto-quebrada",
        descricao: "Uma foto não carrega",
        esperado: "A foto aparece",
        aconteceu: "O navegador não conseguiu mostrar a imagem",
        dados: [
          ["Endereço da foto", foto],
          ...execucao.respostasComErro
            .filter((r) => r.includes(foto))
            .slice(0, 1)
            .map((r): [string, string] => ["Resposta", r]),
        ],
      },
      pagina.locator(`img[src=${JSON.stringify(foto)}]`).first(),
    );
  }

  if (tela === "celular") {
    const sobra = await pagina.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    if (sobra > 1) {
      await execucao.registrar({
        ...comum,
        chave: `cortada:${comum.pagina}`,
        tipo: "pagina-cortada",
        descricao: `No celular, a página passa ${sobra} pixels da largura da tela`,
        esperado: "A página cabe na largura da tela",
        aconteceu: `Sobram ${sobra} pixels para o lado`,
      });
    }
  }
}

interface Diferenca {
  chave: string;
  descricao: string;
  esperado: string;
  aconteceu: string;
  onde: Locator;
}

/** O nome, a descrição e as medidas da página, contra os do cadastro. */
async function compararFicha(
  { pagina }: Execucao,
  certo: ProdutoDoCadastro,
): Promise<Diferenca[]> {
  const titulo = mapa.titulo(pagina).first();
  const artigo = mapa.produto(pagina);
  const tabela = mapa.medidas(pagina);
  const nome = juntarEspacos(await titulo.innerText());
  const texto = juntarEspacos(await artigo.innerText());
  const medidas = compararMedidas(
    certo.medidas,
    (await tabela.count()) > 0 ? await tabela.first().innerText() : null,
  );
  const diferencas: (Diferenca | false)[] = [
    nome !== juntarEspacos(certo.nome) && {
      chave: "nome",
      descricao: nome
        ? `A página chama o produto de "${nome}", e o cadastro, de "${certo.nome}"`
        : "O nome do produto não aparece na página",
      esperado: `O título é "${certo.nome}"`,
      aconteceu: nome ? `O título é "${nome}"` : "O título está vazio",
      onde: titulo,
    },
    !texto.includes(juntarEspacos(certo.descricao)) && {
      chave: "descricao",
      descricao: "A descrição do cadastro não aparece na página",
      esperado: `A página mostra: "${certo.descricao.slice(0, 200)}"`,
      aconteceu: "O texto não está na área do produto",
      onde: artigo,
    },
    medidas !== null && {
      chave: "medidas",
      descricao: medidas,
      esperado: certo.medidas ?? "Nenhuma tabela",
      aconteceu: medidas,
      onde: tabela.first(),
    },
  ];
  return diferencas.filter((d) => d !== false);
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

  for (const { onde, chave, ...diferenca } of certo
    ? await compararFicha(execucao, certo)
    : []) {
    await execucao.registrar(
      {
        ...comum,
        ...diferenca,
        chave: `ficha:${slug}:${chave}`,
        tipo: "ficha-errada",
      },
      (await onde.count()) > 0 ? onde : undefined,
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

/** O preço, o nome, a foto e o selo de cada cartão, na página aberta. */
export async function conferirCartoes(execucao: Execucao, caminho: string) {
  if (execucao.cadastro.size === 0) return;
  for (const cartao of await lerCartoes(execucao)) {
    const { slug, preco, texto, foto } = cartao;
    const certo = execucao.cadastro.get(slug);
    if (!certo) continue;
    const onde = mapa
      .cartoes(execucao.pagina)
      .and(
        execucao.pagina.locator(
          `a[href=${JSON.stringify(`/produto/${slug}`)}]`,
        ),
      )
      .first();
    const comum = { pagina: caminho, produto: slug };
    if (preco !== null && preco !== certo.precoCentavos) {
      await execucao.registrar(
        {
          ...comum,
          chave: `preco-na-lista:${slug}`,
          tipo: "preco-diferente",
          descricao: `A lista mostra ${emReais(preco)}, e o produto custa ${emReais(certo.precoCentavos)}`,
          esperado: `A lista mostra ${emReais(certo.precoCentavos)}, o preço do cadastro`,
          aconteceu: `A lista mostra ${emReais(preco)}`,
        },
        onde,
      );
    }
    if (!juntarEspacos(texto).includes(juntarEspacos(certo.nome))) {
      await execucao.registrar(
        {
          ...comum,
          chave: `nome-na-lista:${slug}`,
          tipo: "ficha-errada",
          descricao: `A lista não mostra o nome "${certo.nome}"`,
          esperado: `O cartão mostra "${certo.nome}"`,
          aconteceu: `O cartão mostra "${juntarEspacos(texto)}"`,
        },
        onde,
      );
    }
    const pecas = [...certo.estoque.values()].reduce((a, b) => a + b, 0);
    const esgotado = mapa.selo.test(texto);
    if (esgotado !== (pecas === 0)) {
      await execucao.registrar(
        {
          ...comum,
          chave: `selo:${slug}`,
          tipo: "ficha-errada",
          descricao: esgotado
            ? "A lista diz que o produto está esgotado, mas há estoque"
            : "A lista não avisa que o produto está esgotado",
          esperado: `O aviso bate com o cadastro, que tem ${contar(pecas, "peça", "peças")}`,
          aconteceu: esgotado
            ? "O cartão diz Esgotado"
            : "O cartão não diz nada",
        },
        onde,
      );
    }
    // A foto que não carregou já é contada como quebrada.
    if (certo.foto && foto?.carregou && foto.endereco !== certo.foto) {
      await execucao.registrar(
        {
          ...comum,
          // A mesma da página do produto: é a mesma foto errada.
          chave: `foto-trocada:${slug}`,
          tipo: "foto-trocada",
          descricao: "A foto principal não é a que está no cadastro",
          esperado: `A foto é ${certo.foto}`,
          aconteceu: `A foto é ${foto.endereco}`,
        },
        onde,
      );
    }
  }
}

export async function lerCartoes({ pagina }: Execucao) {
  const lidos = await mapa.cartoes(pagina).evaluateAll((cartoes) =>
    cartoes.map((cartao) => {
      const img = cartao.querySelector("img");
      return {
        caminho: new URL((cartao as HTMLAnchorElement).href).pathname,
        texto: (cartao as HTMLElement).innerText,
        foto: img && {
          endereco: new URL(img.src).pathname,
          carregou: img.naturalWidth > 0,
        },
      };
    }),
  );
  return lidos.flatMap(({ caminho, texto, foto }) => {
    const slug = slugDoProduto(caminho);
    return slug ? { slug, texto, foto, preco: lerReais(texto) } : [];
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

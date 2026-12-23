// O que o robô sabe testar. Cada função faz o que um cliente faria e registra o
// que der errado.
import { setTimeout as esperar } from "node:timers/promises";
import type { Page } from "playwright";
import { REGRAS } from "../regras.ts";
import { apareceu, type Execucao, type Teste } from "./execucao.ts";
import { mapa, slugDoProduto } from "./mapa.ts";
import type { Tela } from "./tipos.ts";

export interface Link {
  caminho: string;
  texto: string;
}

export interface PaginaVista {
  caminho: string;
  status: number;
  titulo: string;
  links: Link[];
}

/** Em quanto tempo o maior elemento da página apareceu, em milissegundos. */
const medirAparecimento = (pagina: Page) =>
  pagina.evaluate(
    () =>
      new Promise<number>((resolver) => {
        new PerformanceObserver((lista) =>
          resolver(lista.getEntries().at(-1)?.startTime ?? 0),
        ).observe({ type: "largest-contentful-paint", buffered: true });
        // Sem medida, o robô não acusa ninguém.
        setTimeout(() => resolver(0), 1500);
      }),
  );

const lerLinks = (pagina: Page): Promise<Link[]> =>
  pagina.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .map((a) => ({ url: new URL(a.href), texto: a.innerText.trim() }))
      .filter(({ url }) => url.origin === location.origin)
      .map(({ url, texto }) => ({ caminho: url.pathname + url.search, texto })),
  );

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

/** Abre uma página e procura problemas que não dependem de clicar em nada. */
export async function inspecionar(
  execucao: Execucao,
  caminho: string,
): Promise<PaginaVista> {
  const { pagina, tela } = execucao;
  const errosDeCodigo: string[] = [];
  pagina.on("pageerror", (erro) => errosDeCodigo.push(erro.message));

  const resposta = await execucao.abrir(caminho);
  const status = resposta?.status() ?? 0;
  const vista = { caminho, status, titulo: "", links: [] };
  // Quem conta que uma página não abre é o link que levou até ela.
  if (status >= 400) return vista;
  // Um erro pode demorar um pouco para aparecer. O resto é conferido enquanto isso.
  const espera = esperar(300);

  const produto = slugDoProduto(caminho);
  const comum = { pagina: caminho, produto };

  if (tela === "computador") {
    const tempo = await medirAparecimento(pagina);
    if (tempo > REGRAS.robo.lentidaoEmMilissegundos) {
      await execucao.registrar({
        ...comum,
        chave: `lenta:${caminho}`,
        tipo: "pagina-lenta",
        descricao: `A página demora ${(tempo / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} segundos para aparecer`,
      });
    }
  }

  for (const foto of await lerFotosQuebradas(pagina)) {
    await execucao.registrar(
      {
        ...comum,
        chave: `foto:${foto}`,
        tipo: "foto-quebrada",
        descricao: "Uma foto não carrega",
      },
      pagina.locator(`img[src=${JSON.stringify(foto)}]`).first(),
    );
  }

  if (produto && !/R\$\s*\d/.test(await mapa.produto(pagina).innerText())) {
    await execucao.registrar({
      ...comum,
      chave: `preco:${produto}`,
      tipo: "preco-ausente",
      descricao: "O preço do produto não aparece",
    });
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
        chave: `cortada:${caminho}`,
        tipo: "pagina-cortada",
        descricao: `No celular, a página passa ${sobra} pixels da largura da tela`,
      });
    }
  }

  await espera;
  for (const mensagem of new Set(errosDeCodigo)) {
    await execucao.registrar({
      ...comum,
      chave: `codigo:${mensagem}`,
      tipo: "erro-de-codigo",
      descricao: `O código da página falhou: "${mensagem}"`,
    });
  }

  return {
    ...vista,
    titulo: await mapa.titulo(pagina).first().innerText(),
    links: await lerLinks(pagina),
  };
}

export const testeDePagina = (
  caminho: string,
  tela: Tela,
  aoOlhar: (vista: PaginaVista) => void = () => {},
): Teste => ({
  nome: `página ${caminho} no ${tela}`,
  fazendo: `Olhando no ${tela}`,
  produto: slugDoProduto(caminho),
  tela,
  executar: async (execucao) => {
    aoOlhar(await inspecionar(execucao, caminho));
  },
});

/** Clica no link e vê se a página do outro lado abre. */
export const testeDeLink = (origem: string, link: Link): Teste => ({
  nome: `link "${link.texto}" em ${origem}`,
  fazendo: "Seguindo um link",
  produto: slugDoProduto(link.caminho),
  tela: "computador",
  executar: async (execucao) => {
    const { pagina } = execucao;
    await execucao.abrir(origem);
    const alvo = pagina
      .locator(`a[href=${JSON.stringify(link.caminho)}]`)
      .first();
    await alvo.scrollIntoViewIfNeeded();
    const resposta = await execucao.abrir(link.caminho);
    if ((resposta?.status() ?? 0) < 400) return;
    await execucao.registrar({
      chave: `link:${link.caminho}`,
      tipo: "link-quebrado",
      descricao: `O link "${link.texto}" leva a uma página que não abre`,
      pagina: origem,
      produto: slugDoProduto(link.caminho),
      alvo: `a[href=${JSON.stringify(link.caminho)}]`,
    });
  },
});

/** Digita o nome exato do produto na busca e vê se ele aparece. */
export const testeDeBusca = (slug: string, nome: string): Teste => ({
  nome: `busca por "${nome}"`,
  fazendo: "Procurando na busca",
  produto: slug,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina } = execucao;
    await execucao.abrir(mapa.caminhoDaBusca);
    await mapa.busca(pagina).fill(nome);
    await mapa.busca(pagina).press("Enter");
    await pagina.waitForURL(`**${mapa.caminhoDaBusca}?*`);
    await mapa.titulo(pagina).filter({ hasText: nome }).waitFor();
    if (await mapa.linkDoProduto(pagina, slug).isVisible()) return;
    await execucao.registrar({
      chave: `busca:${slug}`,
      tipo: "busca-incompleta",
      descricao: `A busca por "${nome}" não encontra o produto`,
      pagina: pagina.url().slice(execucao.loja.origin.length),
      produto: slug,
    });
  },
});

/**
 * Olha a página do produto, faz o caminho da compra e para na tela de pagamento.
 * `aoOlhar` recebe a página antes de a compra começar.
 */
export const testeDeProduto = (
  slug: string,
  tela: Tela,
  aoOlhar: (vista: PaginaVista) => void = () => {},
): Teste => ({
  nome: `produto ${slug} no ${tela}`,
  fazendo: `Comprando no ${tela}`,
  produto: slug,
  tela,
  executar: async (execucao) => {
    const { pagina } = execucao;
    const caminho = `/produto/${slug}`;
    const vista = await inspecionar(execucao, caminho);
    aoOlhar(vista);
    if (vista.status >= 400) return;

    const botao = mapa.botaoDeComprar(pagina);
    if ((await botao.count()) === 0) {
      const conteudo = await mapa.produto(pagina).innerText();
      // Sem estoque, não ter botão é o certo.
      if (/esgotado/i.test(conteudo)) return;
      await execucao.registrar({
        chave: `botao:${slug}`,
        tipo: "botao-escondido",
        descricao: "A página não tem botão de comprar",
        pagina: caminho,
        produto: slug,
      });
      return;
    }

    const tamanhos = await mapa.tamanhos(pagina).all();
    let bom: (typeof tamanhos)[number] | undefined;
    for (const tamanho of tamanhos) {
      if (await tamanho.isDisabled()) continue;
      await tamanho.click();
      if (await tamanho.isChecked()) {
        bom = tamanho;
        continue;
      }
      const rotulo = tamanho.locator("xpath=ancestor::label");
      const nome = (await rotulo.innerText()).trim();
      await execucao.registrar(
        {
          chave: `tamanho:${slug}:${nome}`,
          tipo: "tamanho-nao-seleciona",
          descricao: `O tamanho ${nome} tem estoque, mas não seleciona`,
          pagina: caminho,
          produto: slug,
        },
        rotulo,
      );
    }
    if (tamanhos.length > 0 && !bom) return;
    await bom?.click();

    if (!(await botao.isVisible())) {
      await execucao.registrar(
        {
          chave: `botao:${slug}`,
          tipo: "botao-escondido",
          descricao:
            tela === "celular"
              ? "O botão de comprar não aparece no celular"
              : "O botão de comprar não aparece",
          pagina: caminho,
          produto: slug,
        },
        // O botão não dá para mostrar, mas o lugar dele, sim.
        botao.locator("xpath=.."),
      );
      return;
    }
    await botao.click();
    const foiParaOCarrinho = await apareceu(mapa.carrinhoComItem(pagina));
    if (foiParaOCarrinho) await execucao.abrir(mapa.caminhoDoCarrinho);
    if (
      !foiParaOCarrinho ||
      !(await apareceu(mapa.linkDoProduto(pagina, slug)))
    ) {
      await execucao.registrar({
        chave: `carrinho:${slug}`,
        tipo: "carrinho-com-erro",
        descricao: "O produto não entra no carrinho",
        pagina: caminho,
        produto: slug,
      });
      return;
    }

    await mapa.campoDeCep(pagina).fill(mapa.cepDeTeste);
    const respostaDoFrete = pagina
      .waitForResponse((r) => r.url().includes("frete"))
      .catch(() => null);
    await mapa.calcularFrete(pagina).click();
    const freteCerto = (await respostaDoFrete)?.ok() ?? false;
    if (!freteCerto || !(await apareceu(mapa.irParaPagamento(pagina)))) {
      await execucao.registrar(
        {
          chave: `frete:${slug}`,
          tipo: "frete-com-erro",
          descricao: "O frete não é calculado, e o cliente não consegue seguir",
          pagina: mapa.caminhoDoCarrinho,
          produto: slug,
        },
        pagina.getByRole("region", { name: "Frete" }),
      );
      return;
    }

    await mapa.irParaPagamento(pagina).click();
    if (await apareceu(mapa.finalizar(pagina))) return;
    await execucao.registrar({
      chave: `pagamento:${slug}`,
      tipo: "pagamento-com-erro",
      descricao: "A tela de pagamento não abre",
      pagina: mapa.caminhoDoPagamento,
      produto: slug,
    });
  },
});

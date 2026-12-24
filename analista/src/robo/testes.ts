// O que o robô sabe testar. Cada função faz o que um cliente faria e registra o
// que der errado.
import { setTimeout as esperar } from "node:timers/promises";
import type { Page } from "playwright";
import { REGRAS } from "../regras.ts";
import { emReais } from "../formatos.ts";
import { compararEstoque } from "./cadastro.ts";
import {
  acharForaDeOrdem,
  conferirTotal,
  lerReais,
  lerValorDe,
  semAcentos,
} from "./compra.ts";
import {
  conferirCabecalho,
  conferirCartoes,
  conferirProduto,
  conferirTexto,
  contarErrosDeCodigo,
  lerCartoes,
} from "./conferencias.ts";
import {
  acharOQueCobre,
  descreverElemento,
  explicarSumico,
} from "./elementos.ts";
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

/** Quando o servidor respondeu e o maior elemento apareceu, em milissegundos. */
const medirAparecimento = (pagina: Page) =>
  pagina.evaluate(async () => {
    const tempo = await new Promise<number>((resolver) => {
      new PerformanceObserver((lista) =>
        resolver(lista.getEntries().at(-1)?.startTime ?? 0),
      ).observe({ type: "largest-contentful-paint", buffered: true });
      // Sem medida, o robô não acusa ninguém.
      setTimeout(() => resolver(0), 1500);
    });
    const [navegacao] = performance.getEntriesByType("navigation");
    const { responseStart = 0 } = (navegacao ??
      {}) as Partial<PerformanceNavigationTiming>;
    return { tempo, resposta: responseStart };
  });

const emSegundos = (ms: number) =>
  `${(ms / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`;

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
    const { tempo, resposta } = await medirAparecimento(pagina);
    if (tempo > REGRAS.robo.lentidaoEmMilissegundos) {
      await execucao.registrar({
        ...comum,
        // Se a categoria é lenta, a página 2 dela também é.
        chave: `lenta:${caminho.split("?")[0]}`,
        tipo: "pagina-lenta",
        descricao: `A página demora ${(tempo / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} segundos para aparecer`,
        esperado: `O conteúdo principal aparece em até ${emSegundos(REGRAS.robo.lentidaoEmMilissegundos)}`,
        aconteceu: `O conteúdo principal levou ${emSegundos(tempo)}`,
        dados: [
          ["Maior elemento na tela (LCP)", emSegundos(tempo)],
          ["Primeira resposta do servidor (TTFB)", emSegundos(resposta)],
        ],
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

  if (produto && !/R\$\s*\d/.test(await mapa.produto(pagina).innerText())) {
    await execucao.registrar({
      ...comum,
      chave: `preco:${produto}`,
      tipo: "preco-ausente",
      descricao: "O preço do produto não aparece",
      esperado: "O preço em reais aparece junto do produto",
      aconteceu: "Nenhum valor em R$ na área do produto",
    });
  }

  if (produto) await conferirProduto(execucao, { pagina: caminho, produto });
  await conferirCartoes(execucao, caminho);
  await conferirTexto(execucao, comum);
  if (caminho === "/") await conferirCabecalho(execucao, caminho);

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
        esperado: "A página cabe na largura da tela",
        aconteceu: `Sobram ${sobra} pixels para o lado`,
      });
    }
  }

  await espera;
  await contarErrosDeCodigo(execucao, comum);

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
    // O link de um produto traz também o preço, em outra linha.
    const texto = link.texto.split("\n")[0];
    await execucao.abrir(origem);
    const alvo = pagina
      .locator(`a[href=${JSON.stringify(link.caminho)}]`)
      .first();
    await alvo.scrollIntoViewIfNeeded();
    const elemento = await descreverElemento(alvo);
    const resposta = await execucao.abrir(
      link.caminho,
      `Clicar no link "${texto}"`,
    );
    if (!resposta || resposta.status() < 400) return;
    await execucao.registrar({
      chave: `link:${link.caminho}`,
      tipo: "link-quebrado",
      descricao: `O link "${texto}" leva a uma página que não abre`,
      esperado: "O link abre uma página da loja",
      aconteceu: `O servidor respondeu com o erro ${resposta.status()}`,
      dados: [
        ["Link", elemento],
        ["Resposta", execucao.descreverResposta(resposta)],
      ],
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
    const buscar = async (texto: string) => {
      execucao.passo(`Buscar por "${texto}"`);
      await mapa.busca(pagina).fill(texto);
      await mapa.busca(pagina).press("Enter");
      await pagina.waitForURL(`**${mapa.caminhoDaBusca}?*`);
      await mapa.titulo(pagina).filter({ hasText: texto }).waitFor();
      return mapa.linkDoProduto(pagina, slug).isVisible();
    };
    await execucao.abrir(mapa.caminhoDaBusca);
    if (await buscar(nome)) {
      const simples = semAcentos(nome);
      if (simples === nome || (await buscar(simples))) return;
      await execucao.registrar({
        chave: "busca-sem-acento",
        podeSerGeral: true,
        tipo: "busca-sem-acento",
        descricao: `A busca acha "${nome}", mas não acha "${simples}"`,
        esperado: "A busca acha o produto com ou sem acento",
        aconteceu: "Sem o acento, o produto não está nos resultados",
        pagina: pagina.url().slice(execucao.loja.origin.length),
        produto: slug,
      });
      return;
    }
    await execucao.registrar({
      chave: `busca:${slug}`,
      tipo: "busca-incompleta",
      descricao: `A busca por "${nome}" não encontra o produto`,
      esperado: "O produto aparece quando alguém busca pelo nome exato",
      aconteceu: "O produto não está nos resultados",
      dados: [
        ["Endereço esperado", `/produto/${slug}`],
        ["Resultados", String(await mapa.produtosDaLista(pagina).count())],
      ],
      pagina: pagina.url().slice(execucao.loja.origin.length),
      produto: slug,
    });
  },
});

/** Escolhe cada ordem por preço e confere os preços das duas primeiras páginas. */
export const testeDeOrdem = (caminho: string): Teste => ({
  nome: `ordem por preço em ${caminho}`,
  fazendo: "Ordenando por preço",
  produto: null,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina } = execucao;
    // Vale o preço do cadastro: um preço errado no cartão é outro problema.
    const lerPrecos = async () =>
      (await lerCartoes(execucao)).flatMap(
        ({ slug, preco }) =>
          execucao.cadastro.get(slug)?.precoCentavos ?? preco ?? [],
      );
    for (const ordem of ["menor", "maior"] as const) {
      await execucao.abrir(caminho);
      const opcao = mapa
        .ordenar(pagina)
        .locator("option", { hasText: new RegExp(`${ordem} preço`, "i") });
      if ((await opcao.count()) === 0) continue;
      const nome = await opcao.innerText();
      execucao.passo(`Ordenar por "${nome}"`);
      await mapa.ordenar(pagina).selectOption({ label: nome });
      // Se o endereço não mudar, os preços abaixo mostram que nada aconteceu.
      await pagina
        .waitForURL(mapa.jaOrdenou, {
          timeout: REGRAS.robo.esperaEmMilissegundos,
        })
        .catch(() => {});
      const endereco = pagina.url().slice(execucao.loja.origin.length);

      const precos = await lerPrecos();
      let trocados = acharForaDeOrdem(precos, ordem);
      const seguinte = mapa.segundaPagina(pagina);
      // Se a primeira página já está errada, é ela que a foto precisa mostrar.
      if (!trocados && (await seguinte.count()) > 0) {
        const href = (await seguinte.getAttribute("href"))!;
        const resposta = await execucao.abrir(href, "Abrir a página 2");
        // Uma página 2 que não abre é outro erro, e outro teste o conta.
        if (resposta?.ok()) precos.push(...(await lerPrecos()));
        trocados = acharForaDeOrdem(precos, ordem);
      }
      if (!trocados) continue;
      const [antes, depois] = trocados;
      await execucao.registrar({
        chave: "ordem",
        tipo: "ordem-errada",
        descricao: `Ordenar por "${nome}" não põe os preços em ordem`,
        esperado:
          ordem === "menor"
            ? "Os preços vão do menor para o maior"
            : "Os preços vão do maior para o menor",
        aconteceu: `${emReais(antes)} vem antes de ${emReais(depois)}`,
        dados: [["Preços na ordem da loja", precos.map(emReais).join(", ")]],
        pagina: endereco,
        produto: null,
      });
    }
  },
});

/**
 * Compara o que está no carrinho com o que o cliente escolheu na página e
 * devolve o preço e a quantidade, para conferir o total depois.
 */
async function conferirCarrinho(
  execucao: Execucao,
  slug: string,
  pedido: { precoCentavos: number | null; tamanho: string },
) {
  const { pagina } = execucao;
  const linha = mapa.linhaDoCarrinho(pagina, slug).first();
  const comum = { pagina: mapa.caminhoDoCarrinho, produto: slug };
  const texto = await linha.innerText();
  const precoCentavos = lerReais(texto);
  const tamanho = mapa.nomes.tamanho.exec(texto)?.[1];

  if (pedido.tamanho && tamanho && tamanho !== pedido.tamanho) {
    await execucao.registrar(
      {
        ...comum,
        chave: `tamanho-trocado:${slug}`,
        tipo: "tamanho-trocado",
        descricao: `O cliente escolhe o tamanho ${pedido.tamanho}, e o carrinho guarda o ${tamanho}`,
        esperado: `O carrinho tem o tamanho ${pedido.tamanho}`,
        aconteceu: `O carrinho tem o tamanho ${tamanho}`,
      },
      linha,
    );
  }
  if (
    pedido.precoCentavos !== null &&
    precoCentavos !== null &&
    precoCentavos !== pedido.precoCentavos
  ) {
    const [naPagina, noCarrinho] = [pedido.precoCentavos, precoCentavos].map(
      emReais,
    );
    await execucao.registrar(
      {
        ...comum,
        chave: `preco-no-carrinho:${slug}`,
        tipo: "valor-errado",
        descricao: `O produto custa ${naPagina} na página e ${noCarrinho} no carrinho`,
        esperado: `O carrinho cobra ${naPagina}, o preço da página`,
        aconteceu: `O carrinho cobra ${noCarrinho}`,
      },
      linha,
    );
  }

  // Uma tela basta: o carrinho é o mesmo nas duas.
  const aumentar = mapa.aumentar(linha);
  if (
    execucao.tela === "computador" &&
    (await aumentar.count()) > 0 &&
    (await aumentar.isEnabled())
  ) {
    execucao.passo("Aumentar a quantidade para 2");
    await aumentar.click();
    const duas = mapa.quantidade(linha).filter({ hasText: /^2$/ });
    if (!(await apareceu(duas, REGRAS.robo.esperaEmMilissegundos / 2))) {
      await execucao.registrar(
        {
          ...comum,
          chave: "quantidade",
          podeSerGeral: true,
          tipo: "quantidade-nao-muda",
          descricao: "O botão de aumentar a quantidade não funciona",
          esperado: "A quantidade passa de 1 para 2",
          aconteceu: `A quantidade ficou em ${await mapa.quantidade(linha).innerText()}`,
          dados: [["Botão", await descreverElemento(aumentar)]],
        },
        linha,
      );
    }
  }
  const quantidade = Number(await mapa.quantidade(linha).innerText());
  return { precoCentavos, quantidade };
}

/** Refaz a conta do total. Os números vêm da própria tela. */
async function conferirConta(
  execucao: Execucao,
  slug: string,
  compra: { precoCentavos: number | null; quantidade: number },
  onde: "carrinho" | "pagamento",
) {
  const { pagina } = execucao;
  const noCarrinho = onde === "carrinho";
  const area = noCarrinho ? mapa.frete(pagina) : mapa.resumoDoPagamento(pagina);
  const texto = await area.innerText();
  const errado = conferirTotal({
    produtos: [compra],
    freteCentavos: lerValorDe(texto, mapa.nomes.frete),
    totalCentavos: lerValorDe(
      texto,
      noCarrinho ? mapa.nomes.totalDoCarrinho : mapa.nomes.totalDoPagamento,
    ),
  });
  if (!errado) return;
  await execucao.registrar(
    {
      ...errado,
      chave: `total:${onde}`,
      podeSerGeral: true,
      tipo: "valor-errado",
      descricao: noCarrinho
        ? "O total do carrinho não bate com os produtos mais o frete"
        : "O total do pagamento não bate com o carrinho",
      pagina: noCarrinho ? mapa.caminhoDoCarrinho : mapa.caminhoDoPagamento,
      produto: slug,
    },
    area,
  );
}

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

    const lugar = { pagina: caminho, produto: slug };
    const botao = mapa.botaoDeComprar(pagina);
    const aVenda = (await botao.count()) > 0;
    const certo = execucao.cadastro.get(slug);
    const naPagina = new Map<string, boolean>();
    for (const tamanho of await mapa.tamanhos(pagina).all()) {
      const rotulo = tamanho.locator("xpath=ancestor::label");
      naPagina.set(
        (await rotulo.innerText()).trim(),
        await tamanho.isEnabled(),
      );
    }
    const diferenca = certo && compararEstoque(certo.estoque, naPagina, aVenda);
    if (diferenca) {
      await execucao.registrar({
        ...lugar,
        chave: `estoque:${slug}`,
        tipo: "estoque-errado",
        descricao: diferenca,
        esperado: "A página vende o que há no estoque, e só isso",
        aconteceu: "O que o cliente vê não bate com o cadastro",
        dados: [
          [
            "Estoque no cadastro",
            [...certo.estoque].map(([t, n]) => `${t}: ${n}`).join(", "),
          ],
        ],
      });
    }
    if (!aVenda) {
      const conteudo = await mapa.produto(pagina).innerText();
      // Sem estoque, não ter botão é o certo.
      if (/esgotado/i.test(conteudo)) return;
      await execucao.registrar({
        chave: `botao:${slug}`,
        tipo: "botao-escondido",
        descricao: "A página não tem botão de comprar",
        esperado: "Um produto com estoque tem o botão de comprar",
        aconteceu: "O botão não existe no HTML da página",
        pagina: caminho,
        produto: slug,
      });
      return;
    }

    /** Se algo cobre o botão, o clique do cliente não chega nele. */
    const estaCoberto = async () => {
      const cobre = await acharOQueCobre(botao);
      if (cobre === null) return false;
      await execucao.registrar(
        {
          chave: `coberto:${slug}`,
          tipo: "botao-coberto",
          descricao: "Algo cobre o botão de comprar, e o clique não chega nele",
          esperado:
            'Clicar em "Adicionar ao carrinho" põe o produto no carrinho',
          aconteceu: "Outro elemento está na frente e recebe o clique",
          dados: [
            ["O que cobre", cobre],
            ["Botão", await descreverElemento(botao)],
          ],
          pagina: caminho,
          produto: slug,
        },
        botao,
      );
      return true;
    };
    // Algo na página inteira também cobriria os tamanhos, que vêm antes.
    if ((await botao.isVisible()) && (await estaCoberto())) return;

    const preco = mapa.preco(pagina);
    const precoCentavos =
      (await preco.count()) > 0 ? lerReais(await preco.innerText()) : null;
    const tamanhos = await mapa.tamanhos(pagina).all();
    let bom: (typeof tamanhos)[number] | undefined;
    let nomeDoBom = "";
    for (const tamanho of tamanhos) {
      if (await tamanho.isDisabled()) continue;
      const rotulo = tamanho.locator("xpath=ancestor::label");
      const nome = (await rotulo.innerText()).trim();
      await tamanho.click();
      if (await tamanho.isChecked()) {
        // Cada tela compra um tamanho: o primeiro no celular, o último no computador.
        if (!bom || tela === "computador") {
          bom = tamanho;
          nomeDoBom = nome;
        }
        continue;
      }
      execucao.passo(`Clicar no tamanho ${nome}`);
      await execucao.registrar(
        {
          chave: `tamanho:${slug}:${nome}`,
          tipo: "tamanho-nao-seleciona",
          descricao: `O tamanho ${nome} tem estoque, mas não seleciona`,
          esperado: `O tamanho ${nome} fica marcado depois do clique`,
          aconteceu: "O clique não muda nada",
          dados: [
            ["Campo", await descreverElemento(tamanho)],
            ["Depois do clique", "checked: false, disabled: false"],
          ],
          pagina: caminho,
          produto: slug,
        },
        rotulo,
      );
    }
    if (tamanhos.length > 0 && !bom) return;
    await bom?.click();
    if (bom) execucao.passo(`Escolher o tamanho ${nomeDoBom}`);
    await contarErrosDeCodigo(execucao, lugar);

    if (!(await botao.isVisible())) {
      await execucao.registrar(
        {
          chave: `botao:${slug}`,
          tipo: "botao-escondido",
          descricao:
            tela === "celular"
              ? "O botão de comprar não aparece no celular"
              : "O botão de comprar não aparece",
          esperado: 'O botão "Adicionar ao carrinho" aparece na página',
          aconteceu: "O botão está no HTML, mas o CSS o esconde",
          dados: [
            ["Botão", await descreverElemento(botao)],
            ["O que esconde", await explicarSumico(botao)],
          ],
          pagina: caminho,
          produto: slug,
        },
        // O botão não dá para mostrar, mas o lugar dele, sim.
        botao.locator("xpath=.."),
      );
      return;
    }
    if (await estaCoberto()) return;
    execucao.passo('Clicar em "Adicionar ao carrinho"');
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
        esperado: "O produto aparece no carrinho",
        aconteceu: foiParaOCarrinho
          ? "O contador do carrinho muda, mas o produto não está lá"
          : "O contador do carrinho não muda depois do clique",
        pagina: caminho,
        produto: slug,
      });
      return;
    }

    const compra = await conferirCarrinho(execucao, slug, {
      precoCentavos,
      tamanho: nomeDoBom,
    });
    await mapa.campoDeCep(pagina).fill(mapa.cepDeTeste);
    const respostaDoFrete = pagina
      .waitForResponse((r) => r.url().includes("frete"))
      .catch(() => null);
    execucao.passo(`Digitar o CEP ${mapa.cepDeTeste} e clicar em "Calcular"`);
    await mapa.calcularFrete(pagina).click();
    const resposta = await respostaDoFrete;
    const freteCerto = resposta?.ok() ?? false;
    if (!freteCerto || !(await apareceu(mapa.irParaPagamento(pagina)))) {
      await execucao.registrar(
        {
          chave: `frete:${slug}`,
          tipo: "frete-com-erro",
          descricao: "O frete não é calculado, e o cliente não consegue seguir",
          esperado:
            "O valor do frete aparece, e o caminho para o pagamento abre",
          aconteceu: !resposta
            ? "A loja não respondeu ao pedido do frete"
            : freteCerto
              ? "O servidor respondeu, mas o caminho para o pagamento não abriu"
              : `O servidor respondeu com o erro ${resposta.status()}`,
          dados: resposta
            ? [
                ["Resposta", execucao.descreverResposta(resposta)],
                [
                  "Conteúdo",
                  (await resposta.text().catch(() => "")).slice(0, 300),
                ],
              ]
            : [],
          pagina: mapa.caminhoDoCarrinho,
          produto: slug,
        },
        mapa.frete(pagina),
      );
      return;
    }

    const noCarrinho = { pagina: mapa.caminhoDoCarrinho, produto: slug };
    await conferirTexto(execucao, noCarrinho);
    await conferirConta(execucao, slug, compra, "carrinho");
    execucao.passo('Clicar em "Ir para o pagamento"');
    await mapa.irParaPagamento(pagina).click();
    if (await apareceu(mapa.finalizar(pagina))) {
      await conferirConta(execucao, slug, compra, "pagamento");
      // Se a compra parou antes, o erro que a parou já foi contado.
      const noPagamento = { pagina: mapa.caminhoDoPagamento, produto: slug };
      await conferirTexto(execucao, noPagamento);
      await contarErrosDeCodigo(execucao, noPagamento);
      return;
    }
    await execucao.registrar({
      chave: `pagamento:${slug}`,
      tipo: "pagamento-com-erro",
      descricao: "A tela de pagamento não abre",
      esperado: 'A tela de pagamento mostra o botão "Finalizar pedido"',
      aconteceu: "O botão não apareceu",
      pagina: mapa.caminhoDoPagamento,
      produto: slug,
    });
  },
});

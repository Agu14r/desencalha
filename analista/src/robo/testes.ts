// O que o robô sabe testar. Cada função faz o que um cliente faria e registra o
// que der errado.
import { setTimeout as esperar } from "node:timers/promises";
import type { Locator, Page } from "playwright";
import { REGRAS } from "../regras.ts";
import { emReais } from "../formatos.ts";
import { compararEstoque, juntarEspacos } from "./cadastro.ts";
import {
  acharForaDeOrdem,
  conferirTotal,
  lerTodosOsReais,
  lerReais,
  lerValorDe,
  semAcentos,
} from "./compra.ts";
import { conferirAparencia } from "./aparencia.ts";
import {
  conferirCabecalho,
  conferirCartoes,
  conferirLinksDeCategoria,
  conferirMidia,
  conferirProduto,
  conferirRepetidos,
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

export const lerLinks = (pagina: Page): Promise<Link[]> =>
  pagina.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .map((a) => ({ url: new URL(a.href), texto: a.innerText.trim() }))
      .filter(({ url }) => url.origin === location.origin)
      .map(({ url, texto }) => ({ caminho: url.pathname + url.search, texto })),
  );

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

  const { pathname } = new URL(pagina.url());
  if (pathname !== caminho.split("?")[0]) {
    await execucao.registrar({
      ...comum,
      chave: `desvio:${caminho}`,
      tipo: "link-errado",
      descricao: `O endereço ${caminho} abre outra página`,
      esperado: "O link abre a página que promete",
      aconteceu: `Quem abre ${caminho} vai parar em ${pathname}`,
    });
    return { ...vista, links: await lerLinks(pagina) };
  }
  const titulo = juntarEspacos(
    (await mapa.titulo(pagina).allInnerTexts()).join(" "),
  );
  // No produto, o nome vazio é uma diferença com o cadastro.
  if (!produto && (!titulo || !(await pagina.title()))) {
    await execucao.registrar({
      ...comum,
      chave: `sem-titulo:${/^\/[^/?]*/.exec(caminho)?.[0]}`,
      tipo: "elemento-sem-nome",
      descricao: "A página não tem título",
      esperado: "A página diz onde o cliente está",
      aconteceu: titulo
        ? "O título da aba está vazio"
        : "Não há um título principal na página",
    });
  }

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

  await conferirMidia(execucao, comum);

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
  await conferirRepetidos(execucao, caminho);
  await conferirLinksDeCategoria(execucao, caminho);
  await conferirCabecalho(execucao, caminho);

  await espera;
  await contarErrosDeCodigo(execucao, comum);

  return {
    ...vista,
    titulo,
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

  if (pedido.tamanho && !tamanho) {
    await execucao.registrar(
      {
        ...comum,
        chave: "sem-tamanho-no-carrinho",
        podeSerGeral: true,
        tipo: "ficha-errada",
        descricao: "O carrinho não mostra o tamanho escolhido",
        esperado: `O carrinho mostra o tamanho ${pedido.tamanho}`,
        aconteceu: "Nenhum tamanho aparece",
      },
      linha,
    );
  }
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
    precoCentavos !== pedido.precoCentavos &&
    // Se o carrinho está certo, o erro é da página, e já foi contado nela.
    precoCentavos !== execucao.cadastro.get(slug)?.precoCentavos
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
  const certo = execucao.cadastro.get(slug);
  const subtotal = lerTodosOsReais(await linha.innerText()).at(-1);
  if (precoCentavos !== null && subtotal !== precoCentavos * quantidade) {
    await execucao.registrar(
      {
        ...comum,
        chave: "subtotal",
        podeSerGeral: true,
        tipo: "valor-errado",
        descricao: "No carrinho, o valor do produto não bate com a quantidade",
        esperado: `${quantidade} × ${emReais(precoCentavos)} = ${emReais(quantidade * precoCentavos)}`,
        aconteceu: `O valor mostrado é ${subtotal === undefined ? "nenhum" : emReais(subtotal)}`,
      },
      linha,
    );
  }
  const totalDosProdutos = lerValorDe(
    await mapa.frete(pagina).innerText(),
    mapa.nomes.totalDosProdutos,
  );
  if (
    precoCentavos !== null &&
    totalDosProdutos !== null &&
    totalDosProdutos !== precoCentavos * quantidade
  ) {
    await execucao.registrar(
      {
        ...comum,
        chave: "total-dos-produtos",
        podeSerGeral: true,
        tipo: "valor-errado",
        descricao: "O total dos produtos não é a soma do que está no carrinho",
        esperado: `O total é ${emReais(quantidade * precoCentavos)}`,
        aconteceu: `O total mostrado é ${emReais(totalDosProdutos)}`,
      },
      mapa.frete(pagina),
    );
  }
  const icone = mapa.carrinhoCom(pagina, quantidade);
  if (
    !(await apareceu(icone, 3000)) ||
    (await icone.innerText()).trim() !== String(quantidade)
  ) {
    await execucao.registrar({
      ...comum,
      chave: "contador",
      podeSerGeral: true,
      tipo: "contagem-errada",
      descricao: "O número no ícone do carrinho está errado",
      esperado: `O ícone mostra ${quantidade}`,
      aconteceu: "O ícone mostra outro número, ou nenhum",
    });
  }
  if (certo) {
    const nome = juntarEspacos(
      await mapa.linkDoProduto(pagina, slug).innerText(),
    );
    if (nome !== juntarEspacos(certo.nome)) {
      await execucao.registrar(
        {
          ...comum,
          chave: "nome-no-carrinho",
          podeSerGeral: true,
          tipo: "ficha-errada",
          descricao: `O carrinho chama o produto de "${nome}"`,
          esperado: `O nome é "${certo.nome}"`,
          aconteceu: `O nome é "${nome}"`,
        },
        linha,
      );
    }
    await conferirFotoDaCompra(execucao, slug, linha, comum.pagina);
  }
  const doCarrinho = mapa.nomes.tamanho.exec(await linha.innerText())?.[1];
  // Se o carrinho não mostra o tamanho, isso já foi contado. O pagamento é
  // comparado com o que o cliente escolheu.
  const tamanhoDaCompra = doCarrinho ?? (pedido.tamanho || undefined);
  return { precoCentavos, quantidade, tamanho: tamanhoDaCompra };
}

/** A foto pequena do carrinho e do pagamento é a do produto. */
async function conferirFotoDaCompra(
  execucao: Execucao,
  slug: string,
  onde: Locator,
  caminho: string,
) {
  const certa = execucao.cadastro.get(slug)?.foto;
  const imagem = onde.locator("img").first();
  if (!certa) return;
  const endereco =
    (await imagem.count()) > 0
      ? await imagem.evaluate(async (img: HTMLImageElement) => {
          await img.decode().catch(() => {});
          // A que não carrega já é contada como quebrada.
          return img.naturalWidth === 0 ? null : new URL(img.src).pathname;
        })
      : "nenhuma";
  if (endereco === null || endereco === certa) return;
  await execucao.registrar(
    {
      // A mesma da página do produto: é a mesma foto errada.
      chave: `foto-trocada:${slug}`,
      tipo: "foto-trocada",
      descricao: "A foto da compra não é a do produto",
      esperado: `A foto é ${certa}`,
      aconteceu: `A foto é ${endereco}`,
      pagina: caminho,
      produto: slug,
    },
    onde,
  );
}

interface CompraNoCarrinho {
  precoCentavos: number | null;
  quantidade: number;
  tamanho: string | undefined;
}

/** O frete e o prazo que o carrinho mostra, contra os do cadastro. */
async function conferirFrete(execucao: Execucao, slug: string) {
  const area = mapa.frete(execucao.pagina);
  const texto = await area.innerText();
  const valor = lerValorDe(texto, mapa.nomes.frete);
  const prazo = Number(mapa.nomes.prazo.exec(texto)?.[1]);
  const certo = execucao.cadastro.get(slug);
  const comum = {
    podeSerGeral: true as const,
    pagina: mapa.caminhoDoCarrinho,
    produto: slug,
  };
  if (certo && valor !== null && valor !== certo.freteCentavos) {
    await execucao.registrar(
      {
        ...comum,
        chave: "frete-do-cadastro",
        tipo: "valor-errado",
        descricao: `O frete cobrado é ${emReais(valor)}, e no cadastro é ${emReais(certo.freteCentavos)}`,
        esperado: `O frete é ${emReais(certo.freteCentavos)}`,
        aconteceu: `O frete é ${emReais(valor)}`,
      },
      area,
    );
  }
  if (certo && prazo && prazo !== certo.prazoDias) {
    await execucao.registrar(
      {
        ...comum,
        chave: "prazo-do-cadastro",
        tipo: "ficha-errada",
        descricao: `O carrinho promete a entrega em ${prazo} dias, e o cadastro diz ${certo.prazoDias}`,
        esperado: `O prazo é de ${certo.prazoDias} dias`,
        aconteceu: `O prazo é de ${prazo} dias`,
      },
      area,
    );
  }
  return valor;
}

/** O pagamento cobra o que o carrinho mostrou, item por item. */
async function conferirPagamento(
  execucao: Execucao,
  slug: string,
  compra: CompraNoCarrinho,
  freteDoCarrinho: number | null,
) {
  const { pagina } = execucao;
  const area = mapa.resumoDoPagamento(pagina);
  const comum = {
    podeSerGeral: true as const,
    pagina: mapa.caminhoDoPagamento,
    produto: slug,
  };
  const frete = lerValorDe(await area.innerText(), mapa.nomes.frete);
  if (frete !== freteDoCarrinho && freteDoCarrinho !== null) {
    const mostrado = frete === null ? "nenhum" : emReais(frete);
    await execucao.registrar(
      {
        ...comum,
        chave: "frete-no-pagamento",
        tipo: "valor-errado",
        descricao: `O frete era ${emReais(freteDoCarrinho)} no carrinho e virou ${mostrado} no pagamento`,
        esperado: `O frete continua ${emReais(freteDoCarrinho)}`,
        aconteceu: `O frete no pagamento é ${mostrado}`,
      },
      area,
    );
  }

  const linha = mapa.itensDoPagamento(pagina).first();
  const texto = await linha.innerText();
  const [, quantos, nome, tamanho] =
    mapa.nomes.itemDoPagamento.exec(texto) ?? [];
  const valor = lerReais(texto);
  const certo = execucao.cadastro.get(slug);
  if (compra.tamanho !== tamanho && nome) {
    await execucao.registrar(
      {
        ...comum,
        chave: "tamanho-no-pagamento",
        tipo: "tamanho-trocado",
        descricao: `A compra é do tamanho ${compra.tamanho ?? "único"}, e o pagamento mostra ${tamanho ?? "nenhum"}`,
        esperado: "O pagamento mostra o tamanho da compra",
        aconteceu: `O pagamento mostra ${tamanho ?? "nenhum"}`,
      },
      linha,
    );
  }
  const errados: string[] = [];
  if (!nome) errados.push("não mostra o produto");
  else if (certo && juntarEspacos(nome) !== juntarEspacos(certo.nome))
    errados.push(`mostra "${nome}"`);
  if (quantos && Number(quantos) !== compra.quantidade)
    errados.push(`mostra ${quantos} em vez de ${compra.quantidade}`);
  if (
    compra.precoCentavos !== null &&
    valor !== compra.precoCentavos * compra.quantidade
  )
    errados.push(`cobra ${valor === null ? "nada" : emReais(valor)}`);
  if (errados.length > 0) {
    await execucao.registrar(
      {
        ...comum,
        chave: "item-no-pagamento",
        tipo: "valor-errado",
        descricao: `O pagamento não repete o que está no carrinho: ${errados.join(", ")}`,
        esperado: `${compra.quantidade} × ${certo?.nome ?? slug}, com o valor do carrinho`,
        aconteceu: juntarEspacos(texto),
      },
      linha,
    );
  }
  await conferirFotoDaCompra(execucao, slug, linha, comum.pagina);

  const botao = mapa.finalizar(pagina);
  const cobre = await acharOQueCobre(botao);
  if (cobre === null && (await botao.isEnabled())) return;
  await execucao.registrar(
    {
      ...comum,
      chave: "finalizar-travado",
      tipo: "compra-travada",
      descricao: "O botão de finalizar o pedido não aceita o clique",
      esperado: "O botão pode ser clicado",
      aconteceu: cobre ? "Outro elemento está na frente" : "Está desativado",
      dados: cobre ? [["O que cobre", cobre]] : [],
    },
    botao,
  );
}

/** O aviso que aparece quando o produto entra no carrinho. */
async function conferirConfirmacao(
  execucao: Execucao,
  slug: string,
  tamanho: string,
) {
  const certo = execucao.cadastro.get(slug);
  const area = mapa.confirmacao(execucao.pagina);
  if (!certo) return;
  const comum = {
    podeSerGeral: true as const,
    pagina: `/produto/${slug}`,
    produto: slug,
  };
  if (!(await apareceu(area, 3000))) {
    await execucao.registrar({
      ...comum,
      chave: "sem-confirmacao",
      tipo: "aviso-ausente",
      descricao: "A loja não avisa que o produto entrou no carrinho",
      esperado: "Uma confirmação aparece depois do clique",
      aconteceu: "Só o número do carrinho muda",
    });
    return;
  }
  const texto = juntarEspacos(await area.innerText());
  const preco = lerReais(texto);
  const mostraTamanho = mapa.nomes.tamanho.exec(texto)?.[1];
  // O aviso é uma parte nova da página, com textos e botões próprios.
  await conferirAparencia(execucao, comum, mapa.areaDaConfirmacao);
  const errados: string[] = [];
  if (!mapa.tituloDaConfirmacao.test(texto)) errados.push("o título");
  if (!texto.includes(certo.nome)) errados.push("o nome");
  if (tamanho && mostraTamanho !== tamanho) errados.push("o tamanho");
  if (certo.foto && !(await area.locator("img").count()))
    errados.push("a foto");
  if (preco !== null && preco !== certo.precoCentavos) errados.push("o preço");
  if (errados.length === 0) return;
  await execucao.registrar(
    {
      ...comum,
      chave: "confirmacao",
      tipo: "ficha-errada",
      descricao: `O aviso de "adicionado ao carrinho" mostra errado: ${errados.join(", ")}`,
      esperado: `${certo.nome}${tamanho && `, tamanho ${tamanho}`}, ${emReais(certo.precoCentavos)}`,
      aconteceu: texto,
    },
    area,
  );
}

/** Diz se o servidor demorou demais para entregar a página aberta. */
const servidorFoiLento = (pagina: Page) =>
  pagina.evaluate((limite) => {
    const [abertura] = performance.getEntriesByType("navigation");
    return (
      ((abertura as PerformanceNavigationTiming | undefined)?.responseEnd ??
        0) > limite
    );
  }, REGRAS.robo.lentidaoEmMilissegundos);

/** Um passo que funciona, mas demora demais. */
async function conferirDemora(
  execucao: Execucao,
  passo: { nome: string; pagina: string; produto: string; inicio: number },
) {
  const demorou = performance.now() - passo.inicio;
  if (demorou <= REGRAS.robo.lentidaoEmMilissegundos) return;
  await execucao.registrar({
    chave: `lento:${passo.nome}`,
    podeSerGeral: true,
    tipo: "passo-lento",
    descricao: `${passo.nome} demora ${emSegundos(demorou)}`,
    esperado: `A loja responde em até ${emSegundos(REGRAS.robo.lentidaoEmMilissegundos)}`,
    aconteceu: `A resposta levou ${emSegundos(demorou)}`,
    pagina: passo.pagina,
    produto: passo.produto,
  });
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
    if (!(await botao.isEnabled())) {
      // Pode ser só um instante, enquanto a página termina de se montar.
      await esperar(1000);
      if (!(await botao.isEnabled())) {
        await execucao.registrar(
          {
            ...lugar,
            chave: `desativado:${slug}`,
            tipo: "compra-travada",
            descricao: "O botão de comprar está desativado",
            esperado: "Com o tamanho escolhido, o botão pode ser clicado",
            aconteceu: "O botão aparece, mas não aceita o clique",
            dados: [["Botão", await descreverElemento(botao)]],
          },
          botao,
        );
        return;
      }
    }
    execucao.passo('Clicar em "Adicionar ao carrinho"');
    const cliqueNoBotao = performance.now();
    await botao.click();
    const foiParaOCarrinho = await apareceu(mapa.carrinhoComItem(pagina));
    if (foiParaOCarrinho) {
      // O clique refaz a página. Se ela já era lenta, a causa é a mesma.
      if (!(await servidorFoiLento(pagina))) {
        await conferirDemora(execucao, {
          ...lugar,
          nome: "Pôr no carrinho",
          inicio: cliqueNoBotao,
        });
      }
      await conferirConfirmacao(execucao, slug, nomeDoBom);
    }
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
    const cliqueNoFrete = performance.now();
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
    await conferirDemora(execucao, {
      ...noCarrinho,
      nome: "Calcular o frete",
      inicio: cliqueNoFrete,
    });
    const frete = await conferirFrete(execucao, slug);
    await conferirTexto(execucao, noCarrinho);
    await conferirMidia(execucao, { ...noCarrinho, produto: null });
    await conferirConta(execucao, slug, compra, "carrinho");
    execucao.passo('Clicar em "Ir para o pagamento"');
    await mapa.irParaPagamento(pagina).click();
    if (await apareceu(mapa.finalizar(pagina))) {
      await conferirConta(execucao, slug, compra, "pagamento");
      await conferirPagamento(execucao, slug, compra, frete);
      // Se a compra parou antes, o erro que a parou já foi contado.
      const noPagamento = { pagina: mapa.caminhoDoPagamento, produto: slug };
      await conferirTexto(execucao, noPagamento);
      await conferirMidia(execucao, { ...noPagamento, produto: null });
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

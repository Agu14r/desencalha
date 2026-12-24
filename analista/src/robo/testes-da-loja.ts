// Os testes que olham para vários produtos de uma vez.
import type { Page } from "playwright";
import { contar } from "../formatos.ts";
import { compararCategoria } from "./cadastro.ts";
import { conferirTotal, lerReais, lerValorDe } from "./compra.ts";
import { lerCartoes } from "./conferencias.ts";
import { descreverElemento } from "./elementos.ts";
import { apareceu, type Execucao, type Teste } from "./execucao.ts";
import { mapa, slugDoProduto } from "./mapa.ts";

/** Percorre a categoria inteira e compara com os produtos do cadastro. */
export const testeDeCategoria = (categoria: string): Teste => ({
  nome: `produtos da categoria ${categoria}`,
  fazendo: "Conferindo uma categoria",
  produto: null,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina, cadastro } = execucao;
    const caminho = mapa.caminhoDaCategoria(categoria);
    const naLoja = new Set<string>();
    const repetidos = new Set<string>();
    const anotar = async () => {
      for (const { slug } of await lerCartoes(execucao)) {
        if (naLoja.has(slug)) repetidos.add(slug);
        naLoja.add(slug);
      }
    };
    // Uma página que não abre é outro erro. Sem ela, não dá para comparar.
    if (!(await execucao.abrir(caminho))?.ok()) return;
    await anotar();
    const doCadastro = [...cadastro.values()].filter(
      (p) => p.categoria === categoria,
    );
    const nomeCerto = doCadastro[0]?.nomeDaCategoria;
    // Sem título nenhum, o erro é outro, e a visita à página o conta.
    const [titulo] = await mapa.titulo(pagina).allInnerTexts();
    if (nomeCerto && titulo && titulo.trim() !== nomeCerto) {
      await execucao.registrar({
        chave: `nome-da-categoria:${categoria}`,
        tipo: "ficha-errada",
        descricao: `A categoria ${nomeCerto} aparece como "${titulo}"`,
        esperado: `O título é "${nomeCerto}"`,
        aconteceu: `O título é "${titulo}"`,
        pagina: caminho,
        produto: null,
      });
    }
    const contagem = mapa.contagem.exec(
      await pagina.locator("main").innerText(),
    )?.[1];
    if (!contagem && naLoja.size > 0) {
      await execucao.registrar({
        chave: "contagem:categoria",
        tipo: "contagem-errada",
        descricao: "A categoria não diz quantos produtos tem",
        esperado: `Está escrito ${contar(doCadastro.length, "produto", "produtos")}`,
        aconteceu: "A contagem não aparece, ou está sem a palavra",
        pagina: caminho,
        produto: null,
      });
    }
    if (contagem && Number(contagem) !== doCadastro.length) {
      await execucao.registrar({
        chave: "contagem:categoria",
        tipo: "contagem-errada",
        descricao: `A categoria diz ter ${contagem} produtos, e tem ${doCadastro.length}`,
        esperado: `Está escrito ${doCadastro.length}`,
        aconteceu: `Está escrito ${contagem}`,
        pagina: caminho,
        produto: null,
      });
    }
    const outras = await mapa
      .paginas(pagina)
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    for (const href of new Set(outras)) {
      if (!href || href === caminho) continue;
      if (!(await execucao.abrir(href))?.ok()) return;
      await anotar();
    }
    const [repetido] = repetidos;
    if (repetido) {
      await execucao.registrar({
        chave: `repetidos:${categoria}`,
        tipo: "produto-repetido",
        descricao: "As páginas da categoria repetem produtos",
        esperado: "Cada produto aparece uma vez",
        aconteceu: `${contar(repetidos.size, "produto se repete", "produtos se repetem")}`,
        pagina: caminho,
        produto: null,
      });
    }
    for (const { slug, situacao } of compararCategoria(
      cadastro,
      categoria,
      naLoja,
    )) {
      await execucao.registrar({
        chave: `categoria:${categoria}:${slug}`,
        tipo: "categoria-errada",
        descricao:
          situacao === "falta"
            ? "O produto não aparece em nenhuma página da categoria dele"
            : "O produto aparece em uma categoria que não é a dele",
        esperado: "A categoria mostra os produtos do cadastro",
        aconteceu:
          situacao === "falta"
            ? `Não está entre os ${naLoja.size} produtos listados`
            : "Está na lista, mas é de outra categoria",
        pagina: caminho,
        produto: slug,
      });
    }
  },
});

/** Escolhe o tamanho pedido, ou o primeiro, e espera o contador do carrinho. */
async function adicionar(
  execucao: Execucao,
  slug: string,
  quantosNoFim: number,
  pedido?: string,
): Promise<boolean> {
  const { pagina } = execucao;
  await execucao.abrir(`/produto/${slug}`);
  for (const tamanho of await mapa.tamanhos(pagina).all()) {
    if (await tamanho.isDisabled()) continue;
    const nome = await tamanho.locator("xpath=ancestor::label").innerText();
    if (pedido && nome.trim() !== pedido) continue;
    await tamanho.click();
    break;
  }
  execucao.passo('Clicar em "Adicionar ao carrinho"');
  await mapa.botaoDeComprar(pagina).click();
  return apareceu(mapa.carrinhoCom(pagina, quantosNoFim));
}

/**
 * Aperta cada botão da página e vê se algo muda: o endereço, um pedido à loja ou
 * o próprio HTML. Não precisa saber para que o botão serve.
 */
export const testeDeBotoes = (caminho: string): Teste => ({
  nome: `botões de ${caminho}`,
  fazendo: "Apertando os botões",
  produto: slugDoProduto(caminho),
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina } = execucao;
    // O cabeçalho é igual em toda a loja, então basta conferi-lo uma vez.
    const soConteudo = caminho !== "/";
    const abrir = async () => {
      await execucao.abrir(caminho);
      await pagina.waitForLoadState("networkidle");
    };
    const botoes = mapa
      .botoes(pagina)
      .and(pagina.locator(soConteudo ? "main button" : "button"));
    await abrir();
    const total = await botoes.count();
    let pedidos = 0;
    pagina.on("request", () => pedidos++);
    const inicio = pagina.url();
    const parados: { nome: string; elemento: string }[] = [];
    for (let i = 0; i < total; i++) {
      if (pagina.url() !== inicio) await abrir();
      const botao = botoes.nth(i);
      // Depois de um clique, a página pode ter menos botões.
      if (!(await botao.isVisible())) continue;
      const nome = await botao.evaluate(
        (b) => b.getAttribute("aria-label") ?? b.textContent.trim(),
      );
      // Um formulário vazio não é enviado, e isso é o certo.
      const campo = pagina
        .locator("form", { has: botao })
        .locator("input[type=search], input[type=text]")
        .first();
      if ((await campo.count()) > 0) await campo.fill("vestido");
      await botao.hover();
      const antes = await tirarRetrato(pagina);
      const pedidosAntes = pedidos;
      execucao.passo(`Clicar em "${nome}"`);
      await botao.click();
      const mudou = async () =>
        pedidos > pedidosAntes ||
        pagina.url() !== inicio ||
        (await tirarRetrato(pagina)) !== antes;
      let reagiu = await mudou();
      for (let vez = 0; !reagiu && vez < 10; vez++) {
        await pagina.waitForTimeout(150);
        reagiu = await mudou();
      }
      await pagina.waitForLoadState("networkidle");
      if (!reagiu)
        parados.push({ nome, elemento: await descreverElemento(botao) });
    }
    const [primeiro] = parados;
    if (!primeiro) return;
    if (pagina.url() !== inicio) await abrir();
    const nomes = parados.map(({ nome }) => `"${nome}"`).join(", ");
    // Botões parados na mesma página costumam ter a mesma causa. Sem os números,
    // "Ver foto 2" e "Ver foto 3" são o mesmo problema em qualquer produto.
    const iguais = new Set(
      parados.map(({ nome }) => nome.replace(/\d+/g, "").trim()),
    );
    await execucao.registrar(
      {
        chave: `parado:${[...iguais].sort().join()}`,
        podeSerGeral: true,
        tipo: "botao-parado",
        descricao:
          parados.length === 1
            ? `O botão ${nomes} não faz nada`
            : `${parados.length} botões não fazem nada: ${nomes}`,
        esperado: "Um clique muda a página, abre outra ou fala com a loja",
        aconteceu: "Nada mudou depois do clique",
        dados: parados
          .slice(0, 3)
          .map(({ elemento }): [string, string] => ["Botão", elemento]),
        pagina: caminho,
        produto: slugDoProduto(caminho),
      },
      botoes
        .filter({ visible: true })
        .and(pagina.getByRole("button", { name: primeiro.nome, exact: true }))
        .first(),
    );
  },
});

/** O HTML da página, sem o que muda só porque o mouse passou por cima. */
const tirarRetrato = (pagina: Page) =>
  pagina
    .evaluate(() =>
      document.body.outerHTML.replace(/--[\w-]+:[^;"]*;?/g, "").trim(),
    )
    // A página estava trocando, e isso já é uma mudança.
    .catch(() => "");

/** Com um produto: links, frete por região e se o carrinho sobrevive. */
export const testeDoCarrinho = (slug: string): Teste => ({
  nome: `carrinho com ${slug}`,
  fazendo: "Conferindo o carrinho",
  produto: null,
  tela: "computador",
  executar: async (execucao) => {
    const { pagina } = execucao;
    const carrinho = { pagina: mapa.caminhoDoCarrinho, produto: null };
    if (!(await adicionar(execucao, slug, 1))) {
      throw new Error(`Não foi possível pôr ${slug} no carrinho`);
    }
    await execucao.abrir(mapa.caminhoDoCarrinho);
    await seguirLinks(execucao, mapa.caminhoDoCarrinho);

    const calcula = async (cep: string) => {
      await mapa.campoDeCep(pagina).fill(cep);
      const resposta = pagina
        .waitForResponse((r) => r.url().includes("frete"))
        .catch(() => null);
      await mapa.calcularFrete(pagina).click();
      const certo = (await resposta)?.ok() ?? false;
      return certo && (await apareceu(mapa.irParaPagamento(pagina)));
    };
    const falharam: string[] = [];
    for (const [cidade, cep] of mapa.cepsDasRegioes) {
      if (!(await calcula(cep))) falharam.push(`${cidade} (${cep})`);
    }
    // Se nem o CEP de sempre funciona, a compra de cada produto já conta isso.
    if (!(await calcula(mapa.cepDeTeste))) return;
    if (falharam.length > 0) {
      const [primeiro] = mapa.cepsDasRegioes.filter(([cidade]) =>
        falharam[0]!.startsWith(cidade),
      );
      execucao.passo(`Digitar o CEP ${primeiro![1]} e clicar em "Calcular"`);
      await calcula(primeiro![1]);
      await execucao.registrar(
        {
          ...carrinho,
          chave: "frete-por-regiao",
          tipo: "frete-com-erro",
          descricao: `O frete não é calculado para ${contar(falharam.length, "região", "regiões")} de ${mapa.cepsDasRegioes.length + 1}`,
          esperado: "O frete é calculado para o país inteiro",
          aconteceu: `Não calcula para ${falharam.join(", ")}`,
        },
        mapa.frete(pagina),
      );
      await calcula(mapa.cepDeTeste);
    }

    execucao.passo('Clicar em "Ir para o pagamento"');
    await mapa.irParaPagamento(pagina).click();
    if (await apareceu(mapa.finalizar(pagina))) {
      await seguirLinks(execucao, mapa.caminhoDoPagamento);
    }

    await execucao.abrir(mapa.caminhoDoCarrinho);
    execucao.passo("Recarregar a página");
    await pagina.reload({ waitUntil: "networkidle" });
    await execucao.abrir(mapa.caminhoDoCarrinho);
    if (await mapa.linhaDoCarrinho(pagina, slug).first().isVisible()) return;
    await execucao.registrar({
      ...carrinho,
      chave: "recarregar",
      tipo: "carrinho-perde-produto",
      descricao: "O carrinho esvazia quando a página é recarregada",
      esperado: "O produto continua no carrinho",
      aconteceu: "O carrinho ficou vazio",
    });
  },
});

/** Vê se os links do conteúdo abrem. Os outros são iguais em toda a loja. */
async function seguirLinks(execucao: Execucao, caminho: string) {
  const { pagina, loja } = execucao;
  const links = await pagina.locator("main a[href]").evaluateAll((todos) =>
    todos.map((a) => ({
      href: (a as HTMLAnchorElement).href,
      texto: (a as HTMLElement).innerText.trim(),
    })),
  );
  for (const { href, texto } of links) {
    const { origin, pathname, search } = new URL(href);
    if (origin !== loja.origin) continue;
    const resposta = await pagina.context().request.get(href);
    if (resposta.status() < 400) continue;
    const alvo = `main a[href=${JSON.stringify(pathname + search)}]`;
    await execucao.registrar(
      {
        chave: `link:${pathname}${search}`,
        tipo: "link-quebrado",
        descricao: `O link "${texto}" leva a uma página que não abre`,
        esperado: "O link abre uma página da loja",
        aconteceu: `O servidor respondeu com o erro ${resposta.status()}`,
        dados: [["Link", `${pathname}${search}`]],
        pagina: caminho,
        produto: null,
        alvo,
      },
      pagina.locator(alvo).first(),
    );
  }
}

/** Tenta levar uma peça a mais do que existe. */
export const testeDeLimite = (
  slug: string,
  tamanho: string,
  pecas: number,
): Teste => ({
  nome: `limite de estoque de ${slug}`,
  fazendo: "Pedindo mais do que há",
  produto: slug,
  tela: "computador",
  executar: async (execucao) => {
    const { pagina } = execucao;
    if (!(await adicionar(execucao, slug, 1, tamanho))) return;
    await execucao.abrir(mapa.caminhoDoCarrinho);
    const linha = mapa.linhaDoCarrinho(pagina, slug).first();
    const quantidade = async () =>
      Number(await mapa.quantidade(linha).innerText());
    execucao.passo(`Aumentar a quantidade até passar de ${pecas}`);
    for (let n = 2; n <= pecas + 1; n++) {
      const aumentar = mapa.aumentar(linha);
      if (!(await aumentar.isEnabled())) return;
      await aumentar.click();
      const chegou = mapa
        .quantidade(linha)
        .filter({ hasText: new RegExp(`^${n}$`) });
      // Um botão que não aumenta é outro erro, contado em outro teste.
      if (!(await apareceu(chegou, 5000))) return;
    }
    await execucao.registrar(
      {
        chave: "limite",
        tipo: "estoque-errado",
        descricao: "O carrinho aceita mais peças do que há no estoque",
        esperado: `Dá para pedir até ${pecas}, o que há no tamanho ${tamanho}`,
        aconteceu: `O carrinho aceitou ${await quantidade()}`,
        pagina: mapa.caminhoDoCarrinho,
        produto: null,
      },
      linha,
    );
  },
});

/** Uma compra com dois produtos: confere os dois, a soma e o botão de remover. */
export const testeDeDoisProdutos = (
  [primeiro, segundo]: [string, string],
  nomeDe: (slug: string) => string,
): Teste => ({
  nome: `carrinho com ${primeiro} e ${segundo}`,
  fazendo: "Comprando dois produtos",
  produto: null,
  tela: "computador",
  executar: async (execucao) => {
    const { pagina } = execucao;
    const comum = { pagina: mapa.caminhoDoCarrinho, produto: null };
    if (!(await adicionar(execucao, primeiro, 1))) {
      throw new Error(`Não foi possível pôr ${primeiro} no carrinho`);
    }
    await adicionar(execucao, segundo, 2);
    await execucao.abrir(mapa.caminhoDoCarrinho);

    const linhaDe = (slug: string) =>
      mapa.linhaDoCarrinho(pagina, slug).first();
    const presentes: string[] = [];
    for (const slug of [primeiro, segundo]) {
      if (await linhaDe(slug).isVisible()) presentes.push(slug);
    }
    const sumiu = [primeiro, segundo].find((s) => !presentes.includes(s));
    if (sumiu) {
      await execucao.registrar({
        ...comum,
        chave: "dois-produtos",
        tipo: "carrinho-perde-produto",
        descricao: "Com dois produtos, o carrinho guarda só um",
        esperado: `O carrinho tem ${nomeDe(primeiro)} e ${nomeDe(segundo)}`,
        aconteceu: `${nomeDe(sumiu)} não está no carrinho`,
      });
    } else {
      await conferirSoma(execucao, [linhaDe(primeiro), linhaDe(segundo)]);
    }

    const [alvo, resto] = presentes;
    if (!alvo) return;
    execucao.passo(`Clicar em "Remover" em ${nomeDe(alvo)}`);
    const linha = linhaDe(alvo);
    await mapa.remover(linha).click();
    const saiu = await linha
      .waitFor({ state: "hidden", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    const restoFicou = !resto || (await linhaDe(resto).isVisible());
    if (saiu && restoFicou) return;
    await execucao.registrar(
      {
        ...comum,
        chave: "remover",
        tipo: "remover-nao-funciona",
        descricao: saiu
          ? "Remover um produto tira os outros também"
          : "O botão de remover não tira o produto do carrinho",
        esperado: `Só ${nomeDe(alvo)} sai do carrinho`,
        aconteceu: saiu
          ? "O outro produto também saiu"
          : `${nomeDe(alvo)} continua no carrinho`,
      },
      saiu ? undefined : linha,
    );
  },
});

async function conferirSoma(
  execucao: Execucao,
  linhas: ReturnType<typeof mapa.linhaDoCarrinho>[],
) {
  const { pagina } = execucao;
  const produtos = await Promise.all(
    linhas.map(async (linha) => ({
      precoCentavos: lerReais(await linha.innerText()),
      quantidade: Number(await mapa.quantidade(linha).innerText()),
    })),
  );
  await mapa.campoDeCep(pagina).fill(mapa.cepDeTeste);
  execucao.passo(`Digitar o CEP ${mapa.cepDeTeste} e clicar em "Calcular"`);
  await mapa.calcularFrete(pagina).click();
  // O frete que não calcula é contado na compra de cada produto.
  if (!(await apareceu(mapa.irParaPagamento(pagina)))) return;
  const area = mapa.frete(pagina);
  const texto = await area.innerText();
  const errado = conferirTotal({
    produtos,
    freteCentavos: lerValorDe(texto, mapa.nomes.frete),
    totalCentavos: lerValorDe(texto, mapa.nomes.totalDoCarrinho),
  });
  if (!errado) return;
  await execucao.registrar(
    {
      ...errado,
      chave: "total:carrinho",
      podeSerGeral: true,
      tipo: "valor-errado",
      descricao: "O total do carrinho não bate com os produtos mais o frete",
      pagina: mapa.caminhoDoCarrinho,
      produto: null,
    },
    area,
  );
}

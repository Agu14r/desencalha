// Os testes que olham para vários produtos de uma vez.
import { compararCategoria } from "./cadastro.ts";
import { conferirTotal, lerReais, lerValorDe } from "./compra.ts";
import { lerCartoes } from "./conferencias.ts";
import { apareceu, type Execucao, type Teste } from "./execucao.ts";
import { mapa } from "./mapa.ts";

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
    const anotar = async () => {
      for (const { slug } of await lerCartoes(execucao)) naLoja.add(slug);
    };
    // Uma página que não abre é outro erro. Sem ela, não dá para comparar.
    if (!(await execucao.abrir(caminho))?.ok()) return;
    await anotar();
    const outras = await mapa
      .paginas(pagina)
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    for (const href of new Set(outras)) {
      if (!href || href === caminho) continue;
      if (!(await execucao.abrir(href))?.ok()) return;
      await anotar();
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

/** Escolhe um tamanho, se houver, e espera o contador do carrinho. */
async function adicionar(
  execucao: Execucao,
  slug: string,
  quantosNoFim: number,
): Promise<boolean> {
  const { pagina } = execucao;
  await execucao.abrir(`/produto/${slug}`);
  for (const tamanho of await mapa.tamanhos(pagina).all()) {
    if (await tamanho.isDisabled()) continue;
    await tamanho.click();
    break;
  }
  execucao.passo('Clicar em "Adicionar ao carrinho"');
  await mapa.botaoDeComprar(pagina).click();
  return apareceu(mapa.carrinhoCom(pagina, quantosNoFim));
}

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

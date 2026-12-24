// O que acontece quando o cliente erra, muda de ideia ou procura outra coisa.
import { setTimeout as esperar } from "node:timers/promises";
import { contar } from "../formatos.ts";
import { juntarEspacos } from "./cadastro.ts";
import { conferirAparencia } from "./aparencia.ts";
import { semAcentos } from "./compra.ts";
import { contarErrosDeCodigo, lerCartoes } from "./conferencias.ts";
import { apareceu, type Teste } from "./execucao.ts";
import { mapa } from "./mapa.ts";

/** Tenta comprar sem escolher o tamanho. */
export const testeSemTamanho = (slug: string): Teste => ({
  nome: `compra de ${slug} sem tamanho`,
  fazendo: "Comprando sem escolher o tamanho",
  produto: slug,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina } = execucao;
    const caminho = `/produto/${slug}`;
    await execucao.abrir(caminho);
    await pagina.waitForLoadState("networkidle");
    // Uma loja que já traz um tamanho escolhido não precisa avisar.
    if (await mapa.tamanhoEscolhido(pagina).count()) return;
    execucao.passo('Clicar em "Adicionar ao carrinho" sem escolher o tamanho');
    await mapa.botaoDeComprar(pagina).click();
    const avisou = await apareceu(mapa.avisoDeErro(pagina), 3000);
    const entrou = await mapa.carrinhoComItem(pagina).isVisible();
    if (avisou && !entrou) return;
    await execucao.registrar({
      chave: "sem-tamanho",
      podeSerGeral: true,
      tipo: "aviso-ausente",
      descricao: entrou
        ? "Dá para comprar sem escolher o tamanho"
        : "A loja não avisa que falta escolher o tamanho",
      esperado: "A página pede o tamanho e não põe nada no carrinho",
      aconteceu: entrou
        ? "Um tamanho que o cliente não escolheu foi para o carrinho"
        : "Nada aparece depois do clique",
      pagina: caminho,
      produto: slug,
    });
  },
});

/** Digita um CEP pela metade e diminui a quantidade. */
export const testeDeEnganos = (slug: string, tamanho: string): Teste => ({
  nome: `enganos no carrinho com ${slug}`,
  fazendo: "Errando de propósito",
  produto: null,
  tela: "computador",
  executar: async (execucao) => {
    const { pagina } = execucao;
    const lugar = { pagina: mapa.caminhoDoCarrinho, produto: null };
    await execucao.abrir(`/produto/${slug}`);
    const opcao = mapa.opcaoDeTamanho(pagina, tamanho);
    if (await opcao.count()) await opcao.click();
    await mapa.botaoDeComprar(pagina).click();
    // Um produto que não entra no carrinho é contado na compra dele.
    if (!(await apareceu(mapa.carrinhoComItem(pagina)))) return;
    await execucao.abrir(mapa.caminhoDoCarrinho);

    // Antes de a página terminar de se montar, o clique a recarrega.
    await pagina.waitForLoadState("networkidle");
    execucao.passo('Digitar o CEP 013 e clicar em "Calcular"');
    await mapa.campoDeCep(pagina).fill("013");
    await mapa.calcularFrete(pagina).click();
    const avisou = await apareceu(mapa.avisoDeErro(pagina), 3000);
    const seguiu = await mapa.irParaPagamento(pagina).isVisible();
    if (!avisou || seguiu) {
      await execucao.registrar(
        {
          ...lugar,
          chave: "cep-errado",
          tipo: "aviso-ausente",
          descricao: seguiu
            ? "O frete aceita um CEP incompleto"
            : "A loja não avisa que o CEP está incompleto",
          esperado: "A página pede um CEP com 8 números",
          aconteceu: seguiu
            ? "O caminho para o pagamento abriu"
            : "Nada aparece depois do clique",
        },
        mapa.frete(pagina),
      );
    }

    await execucao.abrir(mapa.caminhoDoCarrinho);
    const linha = mapa.linhaDoCarrinho(pagina, slug).first();
    const quantos = (n: number) =>
      apareceu(
        mapa.quantidade(linha).filter({ hasText: new RegExp(`^${n}$`) }),
        5000,
      );
    if (!(await mapa.aumentar(linha).isEnabled())) return;
    execucao.passo("Aumentar a quantidade para 2 e voltar para 1");
    await mapa.aumentar(linha).click();
    // Não aumentar é outro erro, contado na compra.
    if (!(await quantos(2))) return;
    await mapa.diminuir(linha).click();
    if (await quantos(1)) return;
    await execucao.registrar(
      {
        ...lugar,
        chave: "diminuir",
        tipo: "quantidade-nao-muda",
        descricao: "O botão de diminuir a quantidade não funciona",
        esperado: "A quantidade volta de 2 para 1",
        aconteceu: (await linha.isVisible())
          ? `A quantidade ficou em ${await mapa.quantidade(linha).innerText()}`
          : "O produto saiu do carrinho",
      },
      (await linha.isVisible()) ? linha : undefined,
    );
  },
});

/** Um endereço que não existe precisa dizer isso. */
export const testeDeEnderecoErrado = (): Teste => ({
  nome: "endereço que não existe",
  fazendo: "Abrindo um endereço errado",
  produto: null,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    for (const caminho of mapa.enderecosErrados) {
      const status = (await execucao.abrir(caminho))?.status() ?? 0;
      if (status === 404) {
        // Quem se perdeu precisa de uma página inteira, com um caminho de volta.
        // Ela pode chegar certa do servidor e quebrar logo depois, no navegador.
        const lugar = { pagina: caminho, produto: null };
        await execucao.pagina.waitForLoadState("networkidle");
        await esperar(300);
        await contarErrosDeCodigo(execucao, lugar);
        await conferirAparencia(execucao, lugar);
        continue;
      }
      await execucao.registrar({
        chave: `endereco-errado:${caminho}`,
        tipo: "aviso-ausente",
        descricao:
          status >= 500
            ? "Um endereço que não existe derruba a página"
            : "Um endereço que não existe abre como se existisse",
        esperado: "A loja diz que a página não existe, com o código 404",
        aconteceu: `O servidor respondeu com o código ${status}`,
        pagina: caminho,
        produto: null,
      });
    }
  },
});

/** Busca uma palavra comum, a mesma em maiúsculas e outra que não existe. */
export const testeDaBuscaGeral = (palavra: string): Teste => ({
  nome: `busca geral por "${palavra}"`,
  fazendo: "Procurando na busca",
  produto: null,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina, cadastro } = execucao;
    const simples = (texto: string) => semAcentos(texto).toLowerCase();
    const buscar = async (texto: string) => {
      const caminho = `${mapa.caminhoDaBusca}?q=${encodeURIComponent(texto)}`;
      await execucao.abrir(caminho, `Buscar por "${texto}"`);
      return {
        caminho,
        slugs: (await lerCartoes(execucao)).map((c) => c.slug),
      };
    };

    const { caminho, slugs } = await buscar(palavra);
    const contagem = mapa.contagem.exec(
      await pagina.locator("main").innerText(),
    )?.[1];
    if (!contagem && slugs.length > 0) {
      await execucao.registrar({
        chave: "contagem:busca",
        tipo: "contagem-errada",
        descricao: "A busca não diz quantos produtos achou",
        esperado: `Está escrito ${contar(slugs.length, "produto", "produtos")}`,
        aconteceu: "A contagem não aparece, ou está sem a palavra",
        pagina: caminho,
        produto: null,
      });
    }
    if (contagem && Number(contagem) !== slugs.length) {
      await execucao.registrar({
        chave: "contagem:busca",
        tipo: "contagem-errada",
        descricao: `A busca diz ${contar(Number(contagem), "produto", "produtos")} e mostra ${slugs.length}`,
        esperado: "O número é o de produtos na tela",
        aconteceu: `Está escrito ${contagem}`,
        pagina: caminho,
        produto: null,
      });
    }
    const aMais = slugs.find((slug) => {
      const certo = cadastro.get(slug);
      return (
        certo &&
        !simples(
          `${certo.nome} ${certo.nomeDaCategoria} ${certo.descricao}`,
        ).includes(simples(palavra))
      );
    });
    if (aMais) {
      await execucao.registrar({
        chave: "busca-demais",
        tipo: "busca-errada",
        descricao: `A busca por "${palavra}" mostra ${cadastro.get(aMais)!.nome}`,
        esperado: "Os resultados têm a palavra buscada",
        aconteceu: "O produto não tem nada a ver com a busca",
        pagina: caminho,
        produto: null,
      });
    }
    // Quem falta com o nome inteiro já é contado no teste de cada produto.
    const faltam = [...cadastro].filter(
      ([slug, { nome }]) =>
        simples(nome).split(" ").includes(simples(palavra)) &&
        !slugs.includes(slug),
    );
    const [falta] = faltam;
    if (falta) {
      await execucao.registrar({
        chave: `busca:${falta[0]}`,
        tipo: "busca-incompleta",
        descricao: `A busca por "${palavra}" não encontra o produto`,
        esperado: "A busca acha todos que têm a palavra no nome",
        aconteceu: `${contar(faltam.length, "produto ficou", "produtos ficaram")} de fora`,
        pagina: caminho,
        produto: falta[0],
      });
    }

    const maiuscula = await buscar(palavra.toUpperCase());
    if (maiuscula.slugs.length < slugs.length) {
      await execucao.registrar({
        chave: "busca-maiuscula",
        tipo: "busca-errada",
        descricao: "A busca muda quando a palavra está em maiúsculas",
        esperado: `Os mesmos ${slugs.length} produtos`,
        aconteceu: `Aparecem ${maiuscula.slugs.length}`,
        pagina: maiuscula.caminho,
        produto: null,
      });
    }
    const nada = await buscar(mapa.palavraQueNaoExiste);
    const texto = juntarEspacos(await pagina.locator("main").innerText());
    if (nada.slugs.length > 0 || !mapa.semResultado.test(texto)) {
      await execucao.registrar({
        chave: "busca-sem-resultado",
        tipo: "busca-errada",
        descricao:
          nada.slugs.length > 0
            ? "A busca por uma palavra que não existe mostra produtos"
            : "A busca sem resultado não avisa o cliente",
        esperado: "A página diz que não achou nada",
        aconteceu:
          nada.slugs.length > 0
            ? `Aparecem ${contar(nada.slugs.length, "produto", "produtos")}`
            : "Não há nenhum aviso",
        pagina: nada.caminho,
        produto: null,
      });
    }
  },
});

/** Escolhe cada miniatura e compara a foto que abre com a do cadastro. */
export const testeDeFotos = (slug: string): Teste => ({
  nome: `fotos de ${slug}`,
  fazendo: "Passando as fotos",
  produto: slug,
  tela: "computador",
  semFotos: true,
  executar: async (execucao) => {
    const { pagina, cadastro } = execucao;
    const certas = cadastro.get(slug)?.fotos ?? [];
    if (certas.length < 2) return;
    const caminho = `/produto/${slug}`;
    await execucao.abrir(caminho);
    await pagina.waitForLoadState("networkidle");
    const atual = () =>
      mapa
        .fotoPrincipal(pagina)
        .evaluate((img) => new URL((img as HTMLImageElement).src).pathname);
    const miniaturas = mapa.miniaturas(pagina);
    const quantas = await miniaturas.count();
    if (quantas !== certas.length) {
      await execucao.registrar({
        chave: "fotos-faltando",
        podeSerGeral: true,
        tipo: "ficha-errada",
        descricao: `A galeria tem ${contar(quantas, "foto", "fotos")}, e o cadastro, ${certas.length}`,
        esperado: "Todas as fotos do cadastro aparecem",
        aconteceu: `Aparecem ${quantas}`,
        pagina: caminho,
        produto: slug,
      });
      return;
    }
    const vistas = [await atual()];
    const inicio = vistas[0]!;
    const [avancar, voltar] = mapa.setasDaGaleria(pagina);
    if ((await avancar!.count()) && (await voltar!.count())) {
      execucao.passo("Avançar uma foto e voltar");
      await avancar!.click();
      const segunda = await atual();
      await voltar!.click();
      const deVolta = await atual();
      // Setas que não fazem nada são botões parados, contados em outro teste.
      const andou = segunda !== inicio;
      if (andou && (segunda !== certas[1] || deVolta !== inicio)) {
        await execucao.registrar(
          {
            chave: "setas",
            podeSerGeral: true,
            tipo: "foto-trocada",
            descricao: "As setas da galeria pulam fotos",
            esperado: "Uma seta abre a próxima foto, e a outra volta",
            aconteceu:
              segunda !== certas[1]
                ? "A próxima foto não é a segunda"
                : "Voltar não leva à foto de antes",
            pagina: caminho,
            produto: slug,
          },
          mapa.fotoPrincipal(pagina),
        );
      }
    }
    await miniaturas.first().click();
    // A primeira é a principal, que tem uma conferência própria.
    for (let i = 1; i < quantas; i++) {
      execucao.passo(`Clicar na foto ${i + 1}`);
      await miniaturas.nth(i).click();
      vistas.push(await atual());
    }
    // Uma galeria que não troca nada é um botão parado, contado em outro teste.
    if (new Set(vistas).size === 1) return;
    const errada = vistas.findIndex((foto, i) => i > 0 && foto !== certas[i]);
    if (errada === -1) return;
    await miniaturas.nth(errada).click();
    await execucao.registrar(
      {
        chave: "galeria",
        podeSerGeral: true,
        tipo: "foto-trocada",
        descricao: `A foto ${errada + 1} da galeria abre outra foto`,
        esperado: `A foto é ${certas[errada]}`,
        aconteceu: `A foto é ${vistas[errada]}`,
        pagina: caminho,
        produto: slug,
      },
      mapa.fotoPrincipal(pagina),
    );
  },
});

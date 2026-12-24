import { describe, expect, test } from "vitest";
import { abrirConversa, concluirMes } from "./conclusoes.ts";
import type { ErroDoPainel, Painel, ProdutoDoPainel } from "./dados.ts";
import { arrumarPrateleiras, type Item } from "./prateleiras.ts";

const produto = (
  slug: string,
  situacao: ProdutoDoPainel["situacao"],
  outros: Partial<ProdutoDoPainel> = {},
): ProdutoDoPainel => ({
  slug,
  nome: slug,
  categoria: "Bolsas",
  foto: null,
  situacao,
  visitas: 100,
  carrinhos: 10,
  taxaDeCarrinho: 0.1,
  vendas: situacao === "vendendo" ? 5 : 0,
  estoque: 10,
  valorEmEstoqueCentavos: 10000,
  diasSemVender: 40,
  antes: null,
  semanas: [],
  diagnostico:
    situacao === "parado"
      ? {
          causa: "Preço alto",
          etapa: "carrinho",
          explicacao: "",
          confianca: "média",
          outrasPistas: [],
          comparacao: [],
          parecidos: 3,
          comparadoCom: [],
        }
      : null,
  ...outros,
});

const erro = (
  id: number,
  slug: string | null,
  gravidade: ErroDoPainel["gravidade"],
): ErroDoPainel => ({
  id,
  titulo: "Erro",
  lugar: slug ?? "Loja toda",
  produto: slug,
  gravidade,
  instavel: false,
  descricao: "Algo falha",
  pagina: "/",
  telas: ["celular"],
  alvo: null,
  foto: "",
  video: null,
  vezes: 3,
  tentativas: 3,
  tecnico: { passos: [], esperado: "", aconteceu: "", dados: [] },
});

/** O plano segue a ordem em que os erros e os parados são passados. */
function montar(produtos: ProdutoDoPainel[], erros: ErroDoPainel[] = []) {
  const origens = [
    ...erros.map((e) => `#erro-${e.id}`),
    ...produtos.filter((p) => p.diagnostico).map((p) => `#${p.slug}`),
  ];
  return {
    produtos,
    listaDeErros: erros,
    plano: origens.map((origem, i) => ({
      prioridade: i + 1,
      fazer: "",
      porque: "",
      lugar: "",
      origem,
      quando: "agora",
      conferirEm: null,
    })),
  } as unknown as Painel;
}

const nomes = (p: Painel) =>
  Object.fromEntries(
    Object.entries<Item[]>({ ...arrumarPrateleiras(p) }).map(
      ([nome, itens]) => [nome, itens.map((i) => i.id)],
    ),
  );

describe("as prateleiras", () => {
  test("cada produto fica na do que é mais urgente nele", () => {
    const p = montar(
      [
        produto("vende", "vendendo"),
        produto("vende-com-foto-quebrada", "vendendo"),
        produto("vende-sem-botao", "vendendo"),
        produto("parado", "parado"),
        produto("parado-com-foto-quebrada", "parado"),
        produto("parado-sem-botao", "parado"),
        produto("esgotado", "esgotado"),
      ],
      [
        erro(1, "vende-sem-botao", "grave"),
        erro(2, "parado-sem-botao", "grave"),
        erro(3, "vende-com-foto-quebrada", "medio"),
        erro(4, "parado-com-foto-quebrada", "medio"),
        erro(5, null, "medio"),
      ],
    );
    expect(nomes(p)).toEqual({
      consertar: ["vende-sem-botao", "parado-sem-botao"],
      parados: ["parado", "parado-com-foto-quebrada"],
      ajustar: ["vende-com-foto-quebrada", "loja-toda"],
      vendendo: ["vende"],
      outros: ["esgotado"],
    });
  });

  test("os parados vão do maior para o menor valor", () => {
    const p = montar([
      produto("pouco", "parado", { valorEmEstoqueCentavos: 100 }),
      produto("muito", "parado", { valorEmEstoqueCentavos: 900 }),
    ]);
    expect(nomes(p).parados).toEqual(["muito", "pouco"]);
  });

  test("um item junta os passos do erro e do produto parado", () => {
    const p = montar([produto("bolsa", "parado")], [erro(1, "bolsa", "grave")]);
    const [bolsa] = arrumarPrateleiras(p).consertar;
    expect(bolsa!.acoes.map((a) => a.origem)).toEqual(["#erro-1", "#bolsa"]);
  });
});

describe("a abertura do painel", () => {
  const abrir = (p: Painel) => abrirConversa(arrumarPrateleiras(p), 815900);

  test("diz quantos produtos precisam de atenção e por quê", () => {
    const p = montar(
      [
        produto("a", "vendendo"),
        produto("b", "parado"),
        produto("c", "parado"),
      ],
      [erro(1, "a", "grave")],
    );
    expect(abrir(p)).toEqual({
      titulo: "Oi! Estes 3 produtos precisam de você",
      detalhe:
        "1 tem um erro que estraga a compra, e 2 prendem R$\u00a08.159,00 no estoque.",
    });
  });

  test("não conta o mesmo produto duas vezes", () => {
    const p = montar([produto("a", "parado")], [erro(1, "a", "grave")]);
    expect(abrir(p).titulo).toBe("Oi! Este produto precisa de você");
  });

  test("um erro grave na loja toda não some", () => {
    expect(abrir(montar([], [erro(1, null, "grave")])).titulo).toBe(
      "Oi! A sua loja precisa de você",
    );
  });

  test("com tudo certo, diz que está tudo certo", () => {
    expect(abrir(montar([produto("a", "vendendo")]))).toEqual({
      titulo: "Oi! Nenhum produto precisa de você agora",
      detalhe: "Nada estraga a compra, e nenhum produto está parado.",
    });
  });
});

test("a conclusão do mês compara com os 30 dias anteriores", () => {
  const mes = (atual: number, anterior: number) =>
    concluirMes({
      atual: { visitas: 0, carrinhos: 0, vendas: atual },
      anterior: { visitas: 0, carrinhos: 0, vendas: anterior },
    });
  expect(mes(102, 121)).toBe("O mês vendeu menos que o anterior");
  expect(mes(130, 100)).toBe("O mês vendeu mais que o anterior");
  expect(mes(101, 100)).toBe("O mês vendeu o mesmo que o anterior");
  expect(mes(5, 0)).toBe("Vendas dos últimos 30 dias");
});

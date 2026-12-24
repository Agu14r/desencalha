import { describe, expect, test } from "vitest";
import { somarDias } from "../datas.ts";
import type { ErroEncontrado } from "../robo/tipos.ts";
import {
  acharEtapa,
  acharParados,
  acharParecidos,
  acharPistas,
  contarDiasParado,
  mediana,
  sugerirPreco,
} from "./analise.ts";
import { diagnosticar, medirConfianca } from "./diagnostico.ts";
import type { Parecidos, ProdutoDaLoja } from "./tipos.ts";

const HOJE = new Date("2026-12-01");
const ha = (dias: number) => somarDias(HOJE, -dias);

let proximoId = 1;
const produto = (mudancas: Partial<ProdutoDaLoja> = {}): ProdutoDaLoja => ({
  id: proximoId++,
  slug: "vestido-azul",
  nome: "Vestido azul",
  categoria: "vestidos",
  precoCentavos: 10800,
  custoCentavos: 5000,
  freteCentavos: 1500,
  prazoEntregaDias: 5,
  fotos: 1,
  foto: null,
  letrasNaDescricao: 130,
  temTabelaDeMedidas: false,
  estoque: [20, 16, 10],
  entrouEm: ha(200),
  voltouAoEstoqueEm: null,
  ultimaVenda: ha(45),
  visitas: 320,
  carrinhos: 2,
  vendas: 0,
  ...mudancas,
});
const queVende = (mudancas: Partial<ProdutoDaLoja> = {}) =>
  produto({
    slug: "outro",
    precoCentavos: 10000,
    fotos: 5,
    temTabelaDeMedidas: true,
    ultimaVenda: ha(1),
    visitas: 290,
    carrinhos: 17,
    vendas: 7,
    ...mudancas,
  });
const parecidos: Parecidos = {
  quantidade: 3,
  nomes: [],
  visitas: 290,
  taxaDeCarrinho: 0.06,
  precoCentavos: 10000,
  freteCentavos: 1500,
  prazoEntregaDias: 5,
  fotos: 5,
  letrasNaDescricao: 130,
};
const TUDO_VISIVEL = { naBusca: true, naPrimeiraPagina: true };

test("mediana de quantidade ímpar e par", () => {
  expect(mediana([9, 1, 5])).toBe(5);
  expect(mediana([1, 3, 5, 100])).toBe(4);
});

describe("regra 1: quando está parado", () => {
  const parados = (mudancas: Partial<ProdutoDaLoja>) =>
    acharParados([produto(mudancas)], HOJE).length;

  test("30 dias sem vender conta, e 29 não", () => {
    expect(parados({ ultimaVenda: ha(30) })).toBe(1);
    expect(parados({ ultimaVenda: ha(29) })).toBe(0);
  });
  test("quem nunca vendeu conta desde que entrou na loja", () => {
    expect(parados({ ultimaVenda: null, entrouEm: ha(8) })).toBe(0);
    expect(parados({ ultimaVenda: null, entrouEm: ha(31) })).toBe(1);
  });
  test("esgotado não conta", () => {
    expect(parados({ estoque: [0, 0] })).toBe(0);
  });
  test("o tênis que voltou ao estoque há 10 dias não está parado", () => {
    const tenis = produto({ ultimaVenda: ha(60), voltouAoEstoqueEm: ha(10) });
    expect(contarDiasParado(tenis, HOJE)).toBe(10);
  });
});

test("regra 2: 46 vestidos de R$ 50 são R$ 2.300 parados", () => {
  expect(acharParados([produto()], HOJE)[0]?.valorParadoCentavos).toBe(230000);
});

test("regra 3: só compara com quem é parecido e vende bem", () => {
  const alvo = produto({ precoCentavos: 10000 });
  const { quantidade } = acharParecidos(alvo, [
    alvo,
    queVende({ precoCentavos: 5000 }),
    queVende({ precoCentavos: 20000 }),
    queVende({ precoCentavos: 90000 }),
    queVende({ precoCentavos: 4999 }),
    queVende({ vendas: 4 }),
    queVende({ categoria: "bolsas" }),
  ]);
  expect(quantidade).toBe(2);
});

describe("regra 4: onde a venda se perde", () => {
  const etapa = (
    mudancas: Partial<ProdutoDaLoja>,
    outros: Partial<Parecidos> = {},
  ) => {
    const achada = acharEtapa(produto(mudancas), { ...parecidos, ...outros });
    return achada.etapa ?? achada.falta;
  };

  test("o vestido azul perde a venda no carrinho", () => {
    expect(etapa({})).toBe("carrinho");
  });
  test("poucas visitas perto dos parecidos", () => {
    expect(etapa({ visitas: 45, carrinhos: 3 })).toBe("visita");
  });
  test("tudo normal, mas ninguém compra", () => {
    expect(etapa({ carrinhos: 19 })).toBe("compra");
  });
  test("sem dados suficientes, não conclui", () => {
    expect(etapa({}, { quantidade: 2 })).toBe("poucos-parecidos");
    expect(etapa({}, { visitas: 99 })).toBe("parecidos-com-poucas-visitas");
    expect(etapa({ visitas: 90, carrinhos: 1 }, { visitas: 150 })).toBe(
      "poucas-visitas",
    );
    expect(etapa({ visitas: 150, carrinhos: 9 })).toBe("poucos-carrinhos");
  });
});

describe("regra 5: pistas", () => {
  const pistasDoCarrinho = (mudancas: Partial<ProdutoDaLoja>) =>
    acharPistas(
      produto({ fotos: 5, temTabelaDeMedidas: true, ...mudancas }),
      parecidos,
      "carrinho",
      TUDO_VISIVEL,
    );

  test("o vestido azul tem duas, e a principal é a falta de fotos", () => {
    expect(acharPistas(produto(), parecidos, "carrinho", TUDO_VISIVEL)).toEqual(
      ["poucas-fotos", "sem-tabela-de-medidas"],
    );
  });
  test("preço conta só acima de 15%", () => {
    expect(pistasDoCarrinho({ precoCentavos: 11500 })).toEqual([]);
    expect(pistasDoCarrinho({ precoCentavos: 11501 })).toEqual(["preco-alto"]);
  });
  test("menos da metade dos tamanhos disponível", () => {
    expect(pistasDoCarrinho({ estoque: [5, 0, 0] })).toEqual([
      "poucos-tamanhos",
    ]);
    expect(pistasDoCarrinho({ estoque: [5, 0] })).toEqual([]);
  });
  test("produto sem tamanho não precisa de tabela de medidas", () => {
    expect(
      pistasDoCarrinho({ estoque: [5], temTabelaDeMedidas: false }),
    ).toEqual([]);
  });
  test("frete acima de 20% e entrega 50% mais demorada", () => {
    const caro = produto({
      precoCentavos: 10000,
      freteCentavos: 2001,
      prazoEntregaDias: 8,
    });
    expect(acharPistas(caro, parecidos, "compra", TUDO_VISIVEL)).toEqual([
      "frete-caro",
      "entrega-demorada",
    ]);
  });
  test("visibilidade vem do robô, e sem ela não há acusação", () => {
    const pistas = (v?: typeof TUDO_VISIVEL) =>
      acharPistas(produto(), parecidos, "visita", v);
    expect(pistas({ naBusca: false, naPrimeiraPagina: false })).toEqual([
      "fora-da-busca",
      "fora-da-primeira-pagina",
    ]);
    expect(pistas(undefined)).toEqual([]);
  });
});

describe("regra 6: confiança", () => {
  const carrinho = { etapa: "carrinho", falta: null } as const;
  const semDados = { etapa: null, falta: "poucas-visitas" } as const;
  const tres = { quantidade: 3 };

  test("uma pista: alta com 4 parecidos, média com 3", () => {
    const pista = ["poucas-fotos" as const];
    expect(medirConfianca(carrinho, { quantidade: 4 }, pista, null)).toBe(
      "alta",
    );
    expect(medirConfianca(carrinho, tres, pista, null)).toBe("media");
  });
  test("duas pistas: média; três ou nenhuma: baixa", () => {
    const tresPistas = [
      "poucas-fotos",
      "preco-alto",
      "descricao-curta",
    ] as const;
    expect(medirConfianca(carrinho, tres, tresPistas.slice(0, 2), null)).toBe(
      "media",
    );
    expect(medirConfianca(carrinho, tres, [...tresPistas], null)).toBe("baixa");
    expect(medirConfianca(carrinho, tres, [], null)).toBe("baixa");
  });
  test("erro grave: alta na mesma etapa, média nas outras", () => {
    const tamanho = { tipo: "tamanho-nao-seleciona" } as const;
    const frete = { tipo: "frete-com-erro" } as const;
    expect(medirConfianca(carrinho, tres, [], tamanho)).toBe("alta");
    expect(medirConfianca(carrinho, tres, [], frete)).toBe("media");
    expect(medirConfianca(semDados, tres, [], tamanho)).toBe("media");
  });
  test("sem dados e sem erro, não há confiança a dar", () => {
    expect(medirConfianca(semDados, tres, [], null)).toBeNull();
  });
});

describe("diagnosticar", () => {
  const loja = () => [produto(), queVende(), queVende(), queVende()];
  const erro = (mudancas: Partial<ErroEncontrado>): ErroEncontrado => ({
    chave: "tamanho",
    tipo: "tamanho-nao-seleciona",
    descricao: "",
    pagina: "/produto/vestido-azul",
    produto: "vestido-azul",
    gravidade: "grave",
    situacao: "confirmado",
    telas: ["computador"],
    vezes: 3,
    prova: "",
    tecnico: { passos: [], esperado: "", aconteceu: "", dados: [] },
    ...mudancas,
  });
  const causa = (erros: ErroEncontrado[]) => {
    const [d] = diagnosticar(loja(), HOJE, { erros, visibilidade: new Map() });
    return [d?.causa, d?.confianca];
  };

  test("sem erros, vale a pista principal", () => {
    expect(causa([])).toEqual(["poucas-fotos", "media"]);
  });
  test("um erro grave confirmado vem antes das pistas", () => {
    expect(causa([erro({})])).toEqual(["tamanho-nao-seleciona", "alta"]);
  });
  test("erro de outro produto, instável ou leve não vira causa", () => {
    expect(
      causa([
        erro({ produto: "outro" }),
        erro({ situacao: "instavel" }),
        erro({ gravidade: "leve" }),
      ]),
    ).toEqual(["poucas-fotos", "media"]);
  });
});

describe("regra 8: sugestão de preço", () => {
  const sugerir = (preco: number, custo: number, dosParecidos: number) =>
    sugerirPreco(
      { precoCentavos: preco, custoCentavos: custo },
      { precoCentavos: dosParecidos },
    );

  test("usa o preço dos parecidos", () => {
    expect(sugerir(12000, 5000, 10000)).toBe(10000);
  });
  test("não baixa mais de 30% de uma vez", () => {
    expect(sugerir(7990, 2600, 4990)).toBe(5593);
  });
  test("não passa do custo", () => {
    expect(sugerir(12000, 11000, 10000)).toBe(11000);
    expect(sugerir(12000, 12000, 10000)).toBeNull();
  });
});

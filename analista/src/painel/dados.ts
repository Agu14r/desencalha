// Tudo que o painel e o pop-up mostram, já com os textos prontos. É gravado em
// painel.json, ao lado da página.
import type { DadosDaAnalise } from "../analisar.ts";
import { contar, emPorcentagem, emReais } from "../formatos.ts";
import {
  explicarDiagnostico,
  NOME_DA_CAUSA,
  NOME_DO_ERRO,
  type Setor,
} from "../plano/textos.ts";
import { capaDoVideo } from "../robo/execucao.ts";
import { REGRAS } from "../regras.ts";
import type {
  Ambiente,
  Etapa,
  Gravidade,
  Tecnico,
  Tela,
} from "../robo/tipos.ts";
import { contarDiasParado, taxaDeCarrinho } from "../vendas/analise.ts";
import type { Diagnostico } from "../vendas/diagnostico.ts";
import type { NumerosDoDia } from "../vendas/carregar.ts";
import type { Pista, ProdutoDaLoja } from "../vendas/tipos.ts";

export type SituacaoDoProduto = "parado" | "vendendo" | "esgotado" | "de-olho";

/** Uma linha da comparação com os produtos parecidos. */
export interface Comparacao {
  nome: string;
  dele: number;
  deles: number;
  textoDele: string;
  textoDeles: string;
  /** É nesta linha que está o problema. */
  destaque: boolean;
}

export interface ProdutoDoPainel {
  slug: string;
  nome: string;
  categoria: string;
  /** O endereço da foto principal na loja. */
  foto: string | null;
  situacao: SituacaoDoProduto;
  visitas: number;
  carrinhos: number;
  taxaDeCarrinho: number;
  vendas: number;
  estoque: number;
  valorEmEstoqueCentavos: number;
  diasSemVender: number;
  /** Os 30 dias anteriores, ou `null` se ele ainda não estava na loja. */
  antes: TotaisDoPeriodo | null;
  semanas: Semana[];
  /** Só nos parados. */
  diagnostico: {
    causa: string;
    /** Onde a venda se perde, ou `null` quando faltam dados. */
    etapa: Etapa | null;
    explicacao: string;
    confianca: string | null;
    outrasPistas: string[];
    comparacao: Comparacao[];
    parecidos: number;
    comparadoCom: string[];
  } | null;
}

export interface ErroDoPainel {
  id: number;
  titulo: string;
  lugar: string;
  produto: string | null;
  gravidade: Gravidade;
  instavel: boolean;
  descricao: string;
  pagina: string;
  telas: Tela[];
  /** Onde o problema está na página, para o pop-up marcar. */
  alvo: string | null;
  foto: string;
  /** Só os erros que estragam a compra têm vídeo. */
  video: string | null;
  /** Em quantas das tentativas ele apareceu. */
  vezes: number;
  tentativas: number;
  tecnico: Tecnico;
}

export interface AcaoDoPainel {
  prioridade: number;
  setor: Setor | null;
  fazer: string;
  porque: string;
  lugar: string;
  /** O produto ou o erro de onde a ação veio, como "#erro-1". */
  origem: string;
  quando: "agora" | "semana" | "depois";
  conferirEm: string | null;
}

export interface Resumo {
  feitaEm: string;
  valorParadoCentavos: number;
  parados: number;
  graves: number;
  erros: number;
}

export interface TotaisDoPeriodo {
  visitas: number;
  carrinhos: number;
  vendas: number;
}

/** Uma semana, a partir do dia em que ela começa. */
export interface Semana extends TotaisDoPeriodo {
  inicio: string;
}

export interface Painel extends Resumo {
  loja: string;
  /** O dia seguinte ao último com números. */
  hoje: string;
  paginasTestadas: number;
  ambiente: Ambiente;
  inconclusos: string[];
  produtos: ProdutoDoPainel[];
  listaDeErros: ErroDoPainel[];
  plano: AcaoDoPainel[];
  periodo: { atual: TotaisDoPeriodo; anterior: TotaisDoPeriodo };
  /** Uma estimativa: a loja não guarda por quanto cada unidade foi vendida. */
  faturamentoCentavos: { atual: number; anterior: number };
  vendasPorSemana: Semana[];
  /** As análises de antes, da mais antiga para a mais nova. */
  historico: Resumo[];
  /** Os erros da análise anterior que não existem mais. */
  resolvidos: string[];
}

export interface AnaliseAnterior extends Resumo {
  chavesDosErros: { chave: string; texto: string }[];
}

/** Reconhece o mesmo erro em duas análises diferentes. */
export const chaveDoErro = (e: {
  tipo: string;
  pagina: string;
  produto: string | null;
}) => [e.tipo, e.pagina, e.produto].join(" ");

const CONFIANCA = { alta: "alta", media: "média", baixa: "baixa" };

export function montarPainel(
  dados: DadosDaAnalise,
  loja: string,
  feitaEm: Date,
  anteriores: AnaliseAnterior[],
): Painel {
  const { hoje, robo, diagnosticos, plano, nomes, produtos, dias } = dados;
  const diasDe = (slug: string) => dados.diasDoProduto.get(slug) ?? [];
  // A mesma ordem do plano, para os dois se lerem juntos.
  const erros = plano.flatMap(({ origem }) => origem.erro ?? []);
  const diagnosticoDe = new Map(diagnosticos.map((d) => [d.produto.slug, d]));
  const nomeDoLugar = (slug: string | null) =>
    slug ? (nomes.get(slug) ?? slug) : "Loja toda";

  const chaves = new Set(erros.map(chaveDoErro));
  const ultima = anteriores.at(-1);
  return {
    feitaEm: feitaEm.toISOString(),
    hoje: hoje.toISOString(),
    loja,
    valorParadoCentavos: diagnosticos.reduce(
      (soma, d) => soma + d.valorParadoCentavos,
      0,
    ),
    parados: diagnosticos.length,
    graves: erros.filter((e) => e.gravidade === "grave").length,
    erros: erros.length,
    paginasTestadas: robo.paginasTestadas,
    ambiente: robo.ambiente,
    inconclusos: robo.inconclusos,
    produtos: produtos.map((p) =>
      montarProduto(p, hoje, diagnosticoDe.get(p.slug), diasDe(p.slug)),
    ),
    listaDeErros: erros.map((erro, i) => ({
      id: i + 1,
      titulo: NOME_DO_ERRO[erro.tipo],
      lugar: nomeDoLugar(erro.produto),
      produto: erro.produto,
      gravidade: erro.gravidade,
      instavel: erro.situacao === "instavel",
      descricao: erro.descricao,
      pagina: erro.pagina,
      telas: erro.telas,
      alvo: erro.alvo ?? null,
      foto: `provas/${capaDoVideo(erro.prova)}`,
      video: erro.prova.endsWith(".webm") ? `provas/${erro.prova}` : null,
      vezes: erro.vezes,
      tentativas: REGRAS.robo.tentativas,
      tecnico: erro.tecnico,
    })),
    plano: plano.map((acao) => {
      const { erro, diagnostico } = acao.origem;
      return {
        prioridade: acao.prioridade,
        setor: acao.setor,
        fazer: acao.oQueFazer,
        porque: acao.porQue,
        lugar: erro ? nomeDoLugar(erro.produto) : diagnostico.produto.nome,
        origem: erro
          ? `#erro-${erros.indexOf(erro) + 1}`
          : `#${diagnostico.produto.slug}`,
        quando: !erro
          ? "semana"
          : erro.gravidade === "grave"
            ? "agora"
            : "depois",
        conferirEm: acao.conferirEm?.toISOString() ?? null,
      };
    }),
    periodo: {
      atual: somarDiasDe(dias.slice(-30)),
      anterior: somarDiasDe(dias.slice(-60, -30)),
    },
    faturamentoCentavos: estimarFaturamento(produtos, dados.diasDoProduto),
    vendasPorSemana: juntarEmSemanas(dias),
    historico: anteriores.map(
      ({ feitaEm, valorParadoCentavos, parados, graves, erros }) => ({
        feitaEm,
        valorParadoCentavos,
        parados,
        graves,
        erros,
      }),
    ),
    // Um teste que não terminou não prova que o erro sumiu.
    resolvidos:
      robo.inconclusos.length > 0 || !ultima
        ? []
        : ultima.chavesDosErros
            .filter(({ chave }) => !chaves.has(chave))
            .map(({ texto }) => texto),
  };
}

const somarDiasDe = (dias: NumerosDoDia[]): TotaisDoPeriodo => ({
  visitas: dias.reduce((s, d) => s + d.visitas, 0),
  carrinhos: dias.reduce((s, d) => s + d.carrinhos, 0),
  vendas: dias.reduce((s, d) => s + d.vendas, 0),
});

/** As unidades vendidas em cada período, pelo preço que o produto tem hoje. */
export function estimarFaturamento(
  produtos: Pick<ProdutoDaLoja, "slug" | "precoCentavos">[],
  diasDoProduto: Map<string, NumerosDoDia[]>,
): Painel["faturamentoCentavos"] {
  const somar = (de: number, ate?: number) =>
    produtos.reduce((soma, { slug, precoCentavos }) => {
      const dias = (diasDoProduto.get(slug) ?? []).slice(de, ate);
      return soma + somarDiasDe(dias).vendas * precoCentavos;
    }, 0);
  return { atual: somar(-30), anterior: somar(-60, -30) };
}

/** As últimas 8 semanas completas, contadas de trás para frente. */
export function juntarEmSemanas(dias: NumerosDoDia[]): Semana[] {
  const semanas: Semana[] = [];
  for (let fim = dias.length; fim >= 7 && semanas.length < 8; fim -= 7) {
    const semana = dias.slice(fim - 7, fim);
    semanas.unshift({
      inicio: semana[0]!.dia.toISOString(),
      ...somarDiasDe(semana),
    });
  }
  return semanas;
}

function montarProduto(
  p: ProdutoDaLoja,
  hoje: Date,
  d: Diagnostico | undefined,
  dias: NumerosDoDia[],
): ProdutoDoPainel {
  const estoque = p.estoque.reduce((a, b) => a + b, 0);
  return {
    slug: p.slug,
    nome: p.nome,
    categoria: p.categoria,
    foto: p.foto,
    situacao: d
      ? "parado"
      : estoque === 0
        ? "esgotado"
        : p.vendas > 0
          ? "vendendo"
          : "de-olho",
    visitas: p.visitas,
    carrinhos: p.carrinhos,
    taxaDeCarrinho: taxaDeCarrinho(p),
    vendas: p.vendas,
    estoque,
    valorEmEstoqueCentavos: estoque * p.custoCentavos,
    diasSemVender: contarDiasParado(p, hoje),
    antes: dias.length >= 60 ? somarDiasDe(dias.slice(-60, -30)) : null,
    semanas: juntarEmSemanas(dias),
    diagnostico: d
      ? {
          causa: NOME_DA_CAUSA[d.causa],
          etapa: d.resultado.etapa,
          explicacao: explicarDiagnostico(d),
          confianca: d.confianca && CONFIANCA[d.confianca],
          outrasPistas: d.pistas
            .filter((pista) => pista !== d.causa)
            .map((pista) => NOME_DA_CAUSA[pista]),
          comparacao: d.parecidos.quantidade > 0 ? comparar(d) : [],
          parecidos: d.parecidos.quantidade,
          comparadoCom: d.parecidos.nomes,
        }
      : null,
  };
}

function comparar({
  produto: p,
  parecidos,
  pistas,
  resultado,
}: Diagnostico): Comparacao[] {
  const linha = (
    nome: string,
    dele: number,
    deles: number,
    escrever: (n: number) => string,
    destaque: boolean,
  ): Comparacao => ({
    nome,
    dele,
    deles,
    textoDele: escrever(dele),
    textoDeles: escrever(deles),
    destaque,
  });
  const tem = (pista: Pista) => pistas.includes(pista);
  const inteiro = (n: number) => n.toLocaleString("pt-BR");
  const emDias = (n: number) => contar(n, "dia", "dias");
  return [
    linha(
      "Visitas",
      p.visitas,
      parecidos.visitas,
      inteiro,
      resultado.etapa === "visita",
    ),
    linha(
      "Vão para o carrinho",
      taxaDeCarrinho(p),
      parecidos.taxaDeCarrinho,
      emPorcentagem,
      resultado.etapa === "carrinho",
    ),
    linha(
      "Preço",
      p.precoCentavos,
      parecidos.precoCentavos,
      emReais,
      tem("preco-alto"),
    ),
    linha("Fotos", p.fotos, parecidos.fotos, inteiro, tem("poucas-fotos")),
    linha(
      "Letras na descrição",
      p.letrasNaDescricao,
      parecidos.letrasNaDescricao,
      inteiro,
      tem("descricao-curta"),
    ),
    linha(
      "Frete",
      p.freteCentavos,
      parecidos.freteCentavos,
      emReais,
      tem("frete-caro"),
    ),
    linha(
      "Entrega",
      p.prazoEntregaDias,
      parecidos.prazoEntregaDias,
      emDias,
      tem("entrega-demorada"),
    ),
  ];
}

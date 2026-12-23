import { REGRAS } from "../regras.ts";
import {
  ETAPA_DO_ERRO_GRAVE,
  type ErroEncontrado,
  type ResultadoDoRobo,
  type TipoDeErro,
} from "../robo/tipos.ts";
import {
  acharEtapa,
  acharParados,
  acharParecidos,
  acharPistas,
  sugerirPreco,
  type Parado,
} from "./analise.ts";
import type {
  Confianca,
  EtapaAchada,
  Parecidos,
  Pista,
  ProdutoDaLoja,
} from "./tipos.ts";

export type Causa =
  TipoDeErro | Pista | "nao-identificada" | "dados-insuficientes";

export interface Diagnostico extends Parado {
  resultado: EtapaAchada;
  parecidos: Parecidos;
  /** Um erro grave no produto vem antes de qualquer outra explicação. */
  erroGrave: ErroEncontrado | null;
  pistas: Pista[];
  causa: Causa;
  /** Vazia quando não há dados suficientes. */
  confianca: Confianca | null;
  precoSugeridoCentavos: number | null;
}

/** Junta os números de venda com o que o robô viu na loja. */
export function diagnosticar(
  produtos: ProdutoDaLoja[],
  hoje: Date,
  robo: Pick<ResultadoDoRobo, "erros" | "visibilidade">,
): Diagnostico[] {
  return acharParados(produtos, hoje).map((parado) => {
    const { produto } = parado;
    const parecidos = acharParecidos(produto, produtos);
    const resultado = acharEtapa(produto, parecidos);
    const pistas = resultado.etapa
      ? acharPistas(
          produto,
          parecidos,
          resultado.etapa,
          robo.visibilidade.get(produto.slug),
        )
      : [];
    const erroGrave =
      robo.erros.find(
        (erro) =>
          erro.produto === produto.slug &&
          erro.gravidade === "grave" &&
          erro.situacao === "confirmado",
      ) ?? null;

    return {
      ...parado,
      resultado,
      parecidos,
      erroGrave,
      pistas,
      causa:
        erroGrave?.tipo ??
        pistas[0] ??
        (resultado.etapa ? "nao-identificada" : "dados-insuficientes"),
      confianca: medirConfianca(resultado, parecidos, pistas, erroGrave),
      precoSugeridoCentavos: pistas.includes("preco-alto")
        ? sugerirPreco(produto, parecidos)
        : null,
    };
  });
}

export function medirConfianca(
  { etapa }: EtapaAchada,
  parecidos: Pick<Parecidos, "quantidade">,
  pistas: Pista[],
  erroGrave: Pick<ErroEncontrado, "tipo"> | null,
): Confianca | null {
  if (erroGrave) {
    return etapa && ETAPA_DO_ERRO_GRAVE[erroGrave.tipo] === etapa
      ? "alta"
      : "media";
  }
  if (!etapa) return null;
  if (pistas.length === 1) {
    return parecidos.quantidade >= REGRAS.vendas.parecidosParaConfiancaAlta
      ? "alta"
      : "media";
  }
  return pistas.length === 2 ? "media" : "baixa";
}

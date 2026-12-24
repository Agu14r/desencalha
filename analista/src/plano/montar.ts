import { somarDias } from "../datas.ts";
import { REGRAS } from "../regras.ts";
import type { ErroEncontrado, Gravidade } from "../robo/tipos.ts";
import type { Diagnostico } from "../vendas/diagnostico.ts";
import {
  CONSERTO,
  passoDaPista,
  passoSemPista,
  SETOR_DA_PISTA,
  type Setor,
} from "./textos.ts";

export interface Acao {
  /** 1 é o mais importante. */
  prioridade: number;
  origem:
    | { erro: ErroEncontrado; diagnostico?: undefined }
    | { diagnostico: Diagnostico; erro?: undefined };
  /** Vazio nos erros que só o desenvolvimento resolve. */
  setor: Setor | null;
  oQueFazer: string;
  porQue: string;
  /** Vazio quando basta rodar a análise de novo depois do conserto. */
  conferirEm: Date | null;
}

/**
 * Primeiro o que estraga a compra, depois os produtos parados, do maior para o
 * menor valor, e por fim os erros que só atrapalham.
 */
export function montarPlano(
  erros: ErroEncontrado[],
  diagnosticos: Diagnostico[],
  hoje: Date,
): Acao[] {
  const deErros = (gravidade: Gravidade) =>
    ordenarPorAlcance(erros.filter((e) => e.gravidade === gravidade)).map(
      (erro) => ({
        origem: { erro },
        // Além de consertar o endereço, alguém pode ter que refazer a foto.
        setor: erro.tipo === "foto-quebrada" ? ("conteudo" as const) : null,
        oQueFazer: CONSERTO[erro.tipo].fazer,
        porQue: `${erro.descricao}. ${CONSERTO[erro.tipo].porque}`,
        conferirEm: null,
      }),
    );
  const deParados = diagnosticos.flatMap((diagnostico) => {
    const passos = diagnostico.pistas.map((p) => ({
      ...passoDaPista(p, diagnostico),
      setor: SETOR_DA_PISTA[p],
    }));
    // Com um erro grave, qualquer outra mudança só faz sentido depois dele.
    if (diagnostico.erroGrave || passos.length === 0) {
      passos.unshift({ ...passoSemPista(diagnostico), setor: "comercial" });
    }
    return passos.map(({ fazer, porque, setor }) => ({
      origem: { diagnostico },
      setor,
      oQueFazer: fazer,
      porQue: porque,
      conferirEm: somarDias(hoje, REGRAS.vendas.diasParaConferir),
    }));
  });

  return [
    ...deErros("grave"),
    ...deParados,
    ...deErros("medio"),
    ...deErros("leve"),
  ].map((acao, i) => ({ ...acao, prioridade: i + 1 }));
}

/** O tipo de erro que aparece em mais produtos vem antes. */
function ordenarPorAlcance(erros: ErroEncontrado[]): ErroEncontrado[] {
  const alcance = (erro: ErroEncontrado) =>
    erros.filter((outro) => outro.tipo === erro.tipo).length;
  return erros.toSorted(
    (a, b) =>
      alcance(b) - alcance(a) ||
      a.tipo.localeCompare(b.tipo) ||
      a.chave.localeCompare(b.chave),
  );
}

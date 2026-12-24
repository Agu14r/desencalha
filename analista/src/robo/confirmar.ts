import { REGRAS } from "../regras.ts";
import type { Teste } from "./execucao.ts";
import type { Falha, Tela } from "./tipos.ts";

export interface FalhaVista {
  falha: Falha;
  teste: Teste;
}

export interface Suspeita extends FalhaVista {
  telas: Tela[];
  /** Aconteceu com mais de um produto, então não é culpa de nenhum deles. */
  geral: boolean;
}

/**
 * Junta as falhas que são o mesmo problema. Uma foto quebrada aparece na
 * categoria, na busca e no produto, mas é um erro só. A escolhida para repetir o
 * teste é, de preferência, a da página do produto, no computador.
 */
export function juntarFalhas(vistas: FalhaVista[]): Suspeita[] {
  const nota = ({ falha, teste }: FalhaVista) =>
    (falha.produto ? 2 : 0) + (teste.tela === "computador" ? 1 : 0);

  return [...Map.groupBy(vistas, (v) => v.falha.chave).values()].map(
    (iguais) => ({
      ...iguais.reduce((a, b) => (nota(b) > nota(a) ? b : a)),
      telas: [...new Set(iguais.map((v) => v.teste.tela))],
      geral:
        iguais.every((v) => v.falha.podeSerGeral) &&
        new Set(iguais.map((v) => v.falha.produto)).size > 1,
    }),
  );
}

/** Decide o que fazer com uma falha, dado em quantas tentativas ela apareceu. */
export function julgar(
  falha: Pick<Falha, "tipo">,
  vezes: number,
): "confirmado" | "instavel" | null {
  const { tentativas, falhasParaRegistrar } = REGRAS.robo;
  if (vezes < falhasParaRegistrar) return null;
  // Lenta em 2 de 3 vezes quer dizer que a mediana passou do limite.
  if (falha.tipo === "pagina-lenta") return "confirmado";
  return vezes >= tentativas ? "confirmado" : "instavel";
}

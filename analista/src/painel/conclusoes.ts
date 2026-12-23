// As frases que abrem cada bloco do painel. Quem vende lê a conclusão primeiro, e
// o gráfico embaixo só mostra de onde ela veio.
import { contar, emReais } from "../formatos.ts";
import type { Painel, Resumo, TotaisDoPeriodo } from "./dados.ts";

/** Quantas de cada 100 visitas chegam a cada etapa. */
export function emCadaCem({ visitas, carrinhos, vendas }: TotaisDoPeriodo) {
  const parte = (n: number) =>
    visitas === 0 ? 0 : Math.min(100, Math.round((n / visitas) * 100));
  return { carrinhos: parte(carrinhos), vendas: parte(vendas) };
}

export function contarOCaminho(totais: TotaisDoPeriodo): string {
  if (totais.visitas === 0) return "Ninguém visitou a loja nos últimos 30 dias";
  const cem = emCadaCem(totais);
  const dizer = (
    total: number,
    parte: number,
    um: string,
    varios: string,
  ): string => {
    if (total === 0) return `nenhuma ${um}`;
    if (parte === 0) return `menos de 1 ${um}`;
    return contar(parte, um, varios);
  };
  return `De cada 100 visitas, ${dizer(totais.carrinhos, cem.carrinhos, "vai para o carrinho", "vão para o carrinho")} e ${dizer(totais.vendas, cem.vendas, "vira venda", "viram venda")}`;
}

/** Uma diferença menor que esta é o sobe e desce normal das vendas. */
const DIFERENCA_QUE_IMPORTA = 0.05;

export function concluirSemanas(semanas: Painel["vendasPorSemana"]): {
  frase: string;
  media: number | null;
} {
  const ultima = semanas.at(-1);
  const outras = semanas.slice(0, -1);
  const media =
    outras.reduce((soma, s) => soma + s.vendas, 0) / (outras.length || 1);
  if (!ultima || media === 0)
    return { frase: "Vendas por semana", media: null };
  const mudou = ultima.vendas / media - 1;
  const frase =
    Math.abs(mudou) < DIFERENCA_QUE_IMPORTA
      ? "A última semana vendeu o mesmo de sempre"
      : `A última semana vendeu ${Math.round(Math.abs(mudou) * 100)}% a ${mudou > 0 ? "mais" : "menos"} que a média`;
  return { frase, media };
}

/** O que melhorou ou piorou entre duas análises. */
export function oQueMudou(antes: Resumo, agora: Resumo) {
  const mudancas: { texto: string; melhorou: boolean }[] = [];
  const comparar = (
    diferenca: number,
    escrever: (quanto: number, lado: string) => string,
  ) => {
    if (diferenca === 0) return;
    mudancas.push({
      texto: escrever(
        Math.abs(diferenca),
        diferenca > 0 ? "a mais" : "a menos",
      ),
      melhorou: diferenca < 0,
    });
  };
  comparar(
    agora.erros - antes.erros,
    (n, lado) => `${contar(n, "erro", "erros")} ${lado} na loja`,
  );
  comparar(
    agora.valorParadoCentavos - antes.valorParadoCentavos,
    (n, lado) => `${emReais(n)} ${lado} parados no estoque`,
  );
  return mudancas;
}

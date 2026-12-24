// As frases que abrem cada bloco do painel. Quem vende lê a conclusão primeiro, e
// o gráfico embaixo só mostra de onde ela veio.
import { contar, emReais } from "../formatos.ts";
import type { Painel, Resumo, TotaisDoPeriodo } from "./dados.ts";
import type { Prateleiras } from "./prateleiras.ts";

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

export function concluirMes({ atual, anterior }: Painel["periodo"]): string {
  if (anterior.vendas === 0) return "Vendas dos últimos 30 dias";
  const mudou = atual.vendas / anterior.vendas - 1;
  if (Math.abs(mudou) < DIFERENCA_QUE_IMPORTA) {
    return "O mês vendeu o mesmo que o anterior";
  }
  return `O mês vendeu ${mudou > 0 ? "mais" : "menos"} que o anterior`;
}

/** O que diz a abertura do painel: primeiro a conclusão, depois o tamanho dela. */
export function abrirConversa(
  { consertar, parados, ajustar }: Prateleiras,
  valorParadoCentavos: number,
): { titulo: string; detalhe: string } {
  const comErro = consertar.filter((i) => i.produto).length;
  const quantos = comErro + parados.length;
  const naLojaToda = comErro < consertar.length;
  // Um produto parado que também tem erro grave está na outra prateleira.
  const totalDeParados =
    parados.length + consertar.filter((i) => i.produto?.diagnostico).length;

  const frases = [
    naLojaToda && "a loja toda tem um erro que estraga a compra",
    comErro > 0 &&
      `${contar(comErro, "tem", "têm")} um erro que estraga a compra`,
    totalDeParados > 0 &&
      `${contar(totalDeParados, "prende", "prendem")} ${emReais(valorParadoCentavos)} no estoque`,
  ].filter((frase) => frase !== false);
  const juntas = [frases.slice(0, -1).join(", "), frases.at(-1)]
    .filter(Boolean)
    .join(", e ");

  if (quantos === 0) {
    return naLojaToda
      ? {
          titulo: "Oi! A sua loja precisa de você",
          detalhe: "Um erro na loja toda estraga a compra.",
        }
      : {
          titulo: "Oi! Nenhum produto precisa de você agora",
          detalhe:
            ajustar.length > 0
              ? "A compra funciona. Há só ajustes para fazer quando der."
              : "Nada estraga a compra, e nenhum produto está parado.",
        };
  }
  return {
    titulo:
      quantos === 1
        ? "Oi! Este produto precisa de você"
        : `Oi! Estes ${quantos} produtos precisam de você`,
    detalhe: `${juntas.charAt(0).toUpperCase()}${juntas.slice(1)}.`,
  };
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

import { availableParallelism } from "node:os";

/**
 * Todos os números que o analista usa para decidir. A explicação de cada um
 * está em docs/03-regras-de-negocio.md.
 */
export const REGRAS = {
  robo: {
    /** Quantas vezes, no total, o robô testa algo que falhou. */
    tentativas: 3,
    /** Com menos falhas do que isto, não é registrado como erro. */
    falhasParaRegistrar: 2,
    /** Uma página é lenta quando o conteúdo principal passa deste tempo. */
    lentidaoEmMilissegundos: 4000,
    /** Quanto o robô espera algo aparecer antes de dizer que falhou. */
    esperaEmMilissegundos: 10_000,
    /** Abaixo disto, a cor do texto some no fundo. O recomendado é 4,5. */
    contrasteMinimo: 2,
    /** Letras menores do que isto, em pixels, quase ninguém lê. */
    letraMinima: 9,
    /** Um erro igual em tantos produtos, e nesta parte da loja, vira um só. */
    minimoDeEspalhados: 5,
    parteDosEspalhados: 0.25,
    /** Metade do processador, sem ocupar o computador inteiro. */
    testesAoMesmoTempo: Math.min(
      Math.max(Math.floor(availableParallelism() / 2), 4),
      6,
    ),
    /** Trava de segurança, para o robô não navegar para sempre. */
    maximoDePaginas: 300,
  },
  vendas: {
    /** Quantos dias sem vender fazem um produto contar como parado. */
    diasParaParado: 30,
    /** O período de visitas, carrinhos e vendas usado nas contas. */
    diasDeHistorico: 30,

    /** Quem serve de comparação. */
    vendasParaComparar: 5,
    minimoDeParecidos: 3,
    precoMinimoDoParecido: 0.5,
    precoMaximoDoParecido: 2,

    /** Abaixo desta parte do valor dos parecidos, há um problema. */
    parteQueIndicaProblema: 0.5,
    /** Com menos do que isto, não dá para concluir nada. */
    minimoDeVisitas: 100,
    minimoDeCarrinhos: 10,

    /** Pistas. */
    precoAcimaDosParecidos: 1.15,
    freteSobreOPreco: 0.2,
    prazoSobreOsParecidos: 1.5,

    /** Quantos parecidos uma pista única precisa para dar confiança alta. */
    parecidosParaConfiancaAlta: 4,

    /** A maior redução de preço que pode ser sugerida de uma vez. */
    maiorReducaoDePreco: 0.3,
    diasParaConferir: 14,
  },
} as const;

export interface TabelaDeMedidas {
  colunas: string[];
  linhas: { tamanho: string; valores: string[] }[];
}

/**
 * Transforma "P: busto 88 cm, cintura 70 cm | M: ..." em tabela. Uma medida sem
 * nome, como em "37: 24,5 cm", vira a coluna "Comprimento".
 */
export function lerMedidas(texto: string): TabelaDeMedidas {
  const linhas = texto.split(" | ").map((linha) => {
    const [tamanho = "", medidas = ""] = linha.split(": ");
    // A vírgula de "24,5" não tem espaço depois, então não separa medidas.
    const partes = medidas.split(", ").map((medida) => {
      const [, nome = "", valor = ""] = /^(\D*?)\s*(\d.*)$/.exec(medida) ?? [];
      return { nome: nome || "comprimento", valor };
    });
    return { tamanho, partes };
  });
  return {
    colunas: (linhas[0]?.partes ?? []).map(
      ({ nome }) => nome.charAt(0).toUpperCase() + nome.slice(1),
    ),
    linhas: linhas.map(({ tamanho, partes }) => ({
      tamanho,
      valores: partes.map(({ valor }) => valor),
    })),
  };
}

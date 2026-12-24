// Tudo que o relatório diz ao vendedor sobre causas e ações.
import { contar, emNumero, emPorcentagem, emReais } from "../formatos.ts";
import { REGRAS } from "../regras.ts";
import type { TipoDeErro } from "../robo/tipos.ts";
import { taxaDeCarrinho } from "../vendas/analise.ts";
import type { Causa, Diagnostico } from "../vendas/diagnostico.ts";
import type { FaltaDeDados, Pista } from "../vendas/tipos.ts";

const {
  diasDeHistorico,
  minimoDeParecidos,
  minimoDeVisitas,
  minimoDeCarrinhos,
} = REGRAS.vendas;

export const NOME_DO_ERRO: Record<TipoDeErro, string> = {
  "tamanho-nao-seleciona": "Tamanho que não seleciona",
  "botao-escondido": "Botão de comprar escondido",
  "botao-coberto": "Botão de comprar coberto",
  "carrinho-com-erro": "Produto não entra no carrinho",
  "tamanho-trocado": "Tamanho trocado no carrinho",
  "valor-errado": "Valor errado na compra",
  "frete-com-erro": "Frete com erro",
  "pagamento-com-erro": "Pagamento não abre",
  "estoque-errado": "Estoque errado na loja",
  "compra-travada": "Compra que trava",
  "ficha-errada": "Informação diferente do cadastro",
  "botao-parado": "Botão que não faz nada",
  "passo-travado": "Página que trava",
  "carrinho-perde-produto": "Carrinho perde produto",
  "remover-nao-funciona": "Remover não funciona",
  "preco-diferente": "Preço diferente na lista",
  "foto-trocada": "Foto trocada",
  "categoria-errada": "Produto na categoria errada",
  "texto-estranho": "Texto de programa na página",
  "texto-invisivel": "Texto que não dá para ler",
  "parte-escondida": "Parte da loja escondida",
  "foto-quebrada": "Foto quebrada",
  "preco-ausente": "Preço ausente",
  "link-quebrado": "Link que não abre",
  "busca-incompleta": "Busca não acha o produto",
  "busca-sem-acento": "Busca exige acento",
  "ordem-errada": "Ordem de preço errada",
  "quantidade-nao-muda": "Quantidade que não muda",
  "pagina-lenta": "Página lenta",
  "pagina-cortada": "Página cortada no celular",
  "secao-vazia": "Área vazia",
  "clique-coberto": "Clique que não chega",
  "passo-lento": "Passo demorado",
  "aviso-ausente": "Falta um aviso",
  "busca-errada": "Busca com resultado errado",
  "contagem-errada": "Contagem errada",
  "produto-repetido": "Produto repetido na lista",
  "link-errado": "Link que leva ao lugar errado",
  "foto-deformada": "Foto deformada",
  "elemento-sem-nome": "Falta o nome para leitores de tela",
  "arquivo-com-erro": "Arquivo que não carrega",
  "erro-de-codigo": "Erro de código",
};

const NOME_DA_PISTA: Record<Pista, string> = {
  "fora-da-busca": "Não aparece na busca",
  "fora-da-primeira-pagina": "Fora da primeira página",
  "poucos-tamanhos": "Poucos tamanhos disponíveis",
  "poucas-fotos": "Poucas fotos",
  "preco-alto": "Preço alto",
  "sem-tabela-de-medidas": "Sem tabela de medidas",
  "descricao-curta": "Descrição curta",
  "frete-caro": "Frete caro",
  "entrega-demorada": "Entrega demorada",
};

/** Quem cuida de cada assunto na loja. */
export type Setor = "comercial" | "conteudo";

export const SETOR_DA_PISTA: Record<Pista, Setor> = {
  "fora-da-busca": "comercial",
  "fora-da-primeira-pagina": "comercial",
  "poucos-tamanhos": "comercial",
  "poucas-fotos": "conteudo",
  "preco-alto": "comercial",
  "sem-tabela-de-medidas": "conteudo",
  "descricao-curta": "conteudo",
  "frete-caro": "comercial",
  "entrega-demorada": "comercial",
};

export const NOME_DA_CAUSA: Record<Causa, string> = {
  ...NOME_DO_ERRO,
  ...NOME_DA_PISTA,
  "nao-identificada": "Causa não identificada",
  "dados-insuficientes": "Não há dados suficientes",
};

/** O que fazer com cada erro e por que isso importa. */
export const CONSERTO: Record<TipoDeErro, { fazer: string; porque: string }> = {
  "tamanho-nao-seleciona": {
    fazer: "Conserte a escolha de tamanho",
    porque: "Quem usa esse tamanho não consegue comprar.",
  },
  "botao-escondido": {
    fazer: "Faça o botão de comprar aparecer",
    porque: "Sem o botão, ninguém consegue comprar por essa tela.",
  },
  "botao-coberto": {
    fazer: "Tire o que está na frente do botão de comprar",
    porque: "O cliente vê o botão, mas o clique não chega nele.",
  },
  "tamanho-trocado": {
    fazer: "Faça o carrinho guardar o tamanho escolhido",
    porque: "O cliente recebe um tamanho que não pediu.",
  },
  "valor-errado": {
    fazer: "Corrija o valor cobrado",
    porque: "O cliente vê um preço e paga outro.",
  },
  "carrinho-com-erro": {
    fazer: "Conserte o botão de adicionar ao carrinho",
    porque: "O cliente clica, e nada entra no carrinho.",
  },
  "frete-com-erro": {
    fazer: "Conserte o cálculo do frete",
    porque: "Sem o frete, o cliente não chega ao pagamento.",
  },
  "pagamento-com-erro": {
    fazer: "Conserte a tela de pagamento",
    porque: "O cliente desiste no último passo da compra.",
  },
  "estoque-errado": {
    fazer: "Faça a loja respeitar o estoque",
    porque: "O cliente não compra o que existe, ou compra o que acabou.",
  },
  "compra-travada": {
    fazer: "Destrave a compra neste ponto",
    porque: "O cliente chega até aqui e não consegue continuar.",
  },
  "ficha-errada": {
    fazer: "Corrija a informação do produto na loja",
    porque: "O cliente decide com base em uma informação errada.",
  },
  "botao-parado": {
    fazer: "Conserte ou retire o botão",
    porque: "O cliente clica, e nada acontece.",
  },
  "passo-travado": {
    fazer: "Destrave a página neste ponto",
    porque: "O cliente tenta, e a página não responde.",
  },
  "carrinho-perde-produto": {
    fazer: "Faça o carrinho guardar tudo que o cliente escolheu",
    porque: "O cliente perde o que escolheu e pode não voltar.",
  },
  "remover-nao-funciona": {
    fazer: "Conserte o botão de remover do carrinho",
    porque: "Quem muda de ideia não consegue seguir só com o que quer.",
  },
  "preco-diferente": {
    fazer: "Mostre na lista o mesmo preço da página",
    porque: "O cliente clica por um preço e encontra outro.",
  },
  "foto-trocada": {
    fazer: "Coloque a foto certa do produto",
    porque: "O cliente vê uma foto que não é a do cadastro.",
  },
  "categoria-errada": {
    fazer: "Mostre o produto na categoria dele",
    porque: "Quem navega pelas categorias não acha o produto.",
  },
  "texto-estranho": {
    fazer: "Tire o texto de programa da página",
    porque: "O cliente lê um valor sem sentido e perde a confiança.",
  },
  "texto-invisivel": {
    fazer: "Mude a cor do texto que não dá para ler",
    porque: "O texto está na página, mas ninguém o vê.",
  },
  "parte-escondida": {
    fazer: "Faça aparecer a parte escondida da página",
    porque: "Sem ela, o cliente não acha o que procura.",
  },
  "foto-quebrada": {
    fazer: "Troque a foto que não carrega",
    porque: "Sem ver o produto, o cliente tende a desistir.",
  },
  "preco-ausente": {
    fazer: "Mostre o preço na página",
    porque: "Sem saber quanto custa, o cliente não decide.",
  },
  "link-quebrado": {
    fazer: "Corrija ou retire o link",
    porque: "Um link que não abre passa a impressão de loja abandonada.",
  },
  "busca-incompleta": {
    fazer: "Faça a busca encontrar o produto",
    porque: "Quem procura pelo nome acha que a loja não tem o produto.",
  },
  "busca-sem-acento": {
    fazer: "Faça a busca aceitar palavras sem acento",
    porque: "No celular, muita gente digita sem acento e não acha nada.",
  },
  "ordem-errada": {
    fazer: "Conserte a ordem por preço",
    porque: "Quem procura pelo preço vê primeiro o que não quer.",
  },
  "quantidade-nao-muda": {
    fazer: "Conserte o botão de aumentar a quantidade",
    porque: "Quem quer levar mais de um não consegue.",
  },
  "pagina-lenta": {
    fazer: "Deixe a página mais rápida",
    porque: "Parte dos clientes sai antes de a página aparecer.",
  },
  "pagina-cortada": {
    fazer: "Ajuste a página para caber na tela do celular",
    porque: "No celular, parte do conteúdo fica fora da tela.",
  },
  "secao-vazia": {
    fazer: "Preencha a área ou tire-a da página",
    porque: "O cliente vê um título sem nada embaixo.",
  },
  "clique-coberto": {
    fazer: "Tire o que está na frente",
    porque: "O cliente clica, e outro elemento recebe o clique.",
  },
  "passo-lento": {
    fazer: "Deixe este passo mais rápido",
    porque: "Quem espera demais acha que a loja quebrou.",
  },
  "aviso-ausente": {
    fazer: "Avise o cliente quando algo não dá certo",
    porque: "Sem aviso, o cliente não sabe o que corrigir.",
  },
  "busca-errada": {
    fazer: "Corrija os resultados da busca",
    porque: "O cliente não acha o que procurou.",
  },
  "contagem-errada": {
    fazer: "Mostre o número certo de produtos",
    porque: "O número não bate com o que aparece na lista.",
  },
  "produto-repetido": {
    fazer: "Mostre cada produto uma vez só",
    porque: "O produto repetido ocupa o lugar de outro.",
  },
  "link-errado": {
    fazer: "Corrija o destino do link",
    porque: "O cliente clica em uma coisa e abre outra.",
  },
  "foto-deformada": {
    fazer: "Mostre a foto na proporção certa",
    porque: "Esticada, a foto não mostra como o produto é.",
  },
  "elemento-sem-nome": {
    fazer: "Dê um nome ao elemento",
    porque: "Quem não enxerga não sabe para que ele serve.",
  },
  "arquivo-com-erro": {
    fazer: "Corrija o endereço do arquivo",
    porque: "Sem ele, parte da página pode não funcionar.",
  },
  "erro-de-codigo": {
    fazer: "Peça para quem cuida do site ver este erro",
    porque: "Hoje não atrapalha a compra, mas pode virar um problema maior.",
  },
};

export const EXPLICACAO_DA_ETAPA = {
  visita: "Quase ninguém chega à página do produto.",
  carrinho: "As pessoas veem o produto, mas não o colocam no carrinho.",
  compra: "As pessoas colocam o produto no carrinho, mas desistem de comprar.",
} as const;

export function explicarFalta(falta: FaltaDeDados, d: Diagnostico): string {
  switch (falta) {
    case "poucos-parecidos":
      return `Só ${contar(d.parecidos.quantidade, "produto parecido vende bem", "produtos parecidos vendem bem")}. São necessários pelo menos ${minimoDeParecidos} para comparar.`;
    case "parecidos-com-poucas-visitas":
      return `Os produtos parecidos têm menos de ${minimoDeVisitas} visitas em ${diasDeHistorico} dias, pouco para comparar.`;
    case "poucas-visitas":
      return `O produto teve ${contar(d.produto.visitas, "visita", "visitas")} em ${diasDeHistorico} dias. São necessárias pelo menos ${minimoDeVisitas} para concluir.`;
    case "poucos-carrinhos":
      return `O produto foi para o carrinho ${contar(d.produto.carrinhos, "vez", "vezes")} em ${diasDeHistorico} dias. São necessárias pelo menos ${minimoDeCarrinhos} para concluir.`;
  }
}

interface Passo {
  fazer: string;
  porque: string;
}

/** O que fazer com cada pista, com os números do produto. */
export function passoDaPista(pista: Pista, d: Diagnostico): Passo {
  const { produto: p, parecidos } = d;
  switch (pista) {
    case "fora-da-busca":
      return {
        fazer: "Faça o produto aparecer na busca pelo próprio nome",
        porque: "Quem procura por ele acha que a loja não tem.",
      };
    case "fora-da-primeira-pagina":
      return {
        fazer: "Leve o produto para a primeira página da categoria",
        porque: `O produto só aparece da segunda página em diante e teve ${emNumero(p.visitas)} visitas, contra ${emNumero(parecidos.visitas)} dos parecidos.`,
      };
    case "poucos-tamanhos":
      return {
        fazer: "Reponha os tamanhos que faltam",
        porque: `Só ${p.estoque.filter((n) => n > 0).length} de ${p.estoque.length} tamanhos têm estoque.`,
      };
    case "poucas-fotos": {
      const faltam = Math.ceil(parecidos.fotos) - p.fotos;
      return {
        fazer: `Adicione ${contar(faltam, "foto", "fotos")}, incluindo uma do produto em uso`,
        porque: `O produto tem ${contar(p.fotos, "foto", "fotos")}, e os parecidos que vendem têm ${emNumero(parecidos.fotos)}.`,
      };
    }
    case "preco-alto": {
      const acima = p.precoCentavos / parecidos.precoCentavos - 1;
      const porque = `O produto custa ${emReais(p.precoCentavos)}, ${emPorcentagem(acima)} acima dos ${emReais(parecidos.precoCentavos)} dos parecidos.`;
      return d.precoSugeridoCentavos === null
        ? {
            fazer: "Reveja o preço de compra com o fornecedor",
            porque: `${porque} O custo não deixa baixar o preço.`,
          }
        : {
            fazer: `Teste o preço de ${emReais(d.precoSugeridoCentavos)}`,
            porque: `${porque} O valor sugerido não fica abaixo do custo.`,
          };
    }
    case "sem-tabela-de-medidas":
      return {
        fazer: "Coloque a tabela de medidas",
        porque: "Sem ela, o cliente não sabe qual tamanho serve.",
      };
    case "descricao-curta":
      return {
        fazer: "Escreva uma descrição mais completa",
        porque: "A descrição tem menos da metade do texto dos parecidos.",
      };
    case "frete-caro":
      return {
        fazer: "Baixe o frete ou inclua parte dele no preço",
        porque: `O frete é de ${emReais(p.freteCentavos)}, ${emPorcentagem(p.freteCentavos / p.precoCentavos)} do preço. O dos parecidos é de ${emReais(parecidos.freteCentavos)}.`,
      };
    case "entrega-demorada":
      return {
        fazer: "Procure uma entrega mais rápida",
        porque: `A entrega leva até ${p.prazoEntregaDias} dias, e a dos parecidos, ${emNumero(parecidos.prazoEntregaDias)}.`,
      };
  }
}

/** O passo de um produto parado que não tem nenhuma pista. */
export function passoSemPista(d: Diagnostico): Passo {
  if (d.erroGrave) {
    return {
      fazer: "Depois do conserto, veja se o produto volta a vender",
      porque: `Há um erro que estraga a compra: ${d.erroGrave.descricao}.`,
    };
  }
  if (d.resultado.falta) {
    return {
      fazer: "Divulgue o produto e espere juntar mais números",
      porque: explicarFalta(d.resultado.falta, d),
    };
  }
  return {
    fazer: "Peça a opinião de alguns clientes sobre este produto",
    porque: `${EXPLICACAO_DA_ETAPA[d.resultado.etapa]} Nenhuma das pistas conhecidas explica o motivo.`,
  };
}

/** A conclusão em uma ou duas frases, com os números que a sustentam. */
export function explicarDiagnostico(d: Diagnostico): string {
  const { produto: p, parecidos, resultado } = d;
  if (resultado.falta) return explicarFalta(resultado.falta, d);
  const numeros = {
    visita: `Foram ${contar(p.visitas, "visita", "visitas")} em ${diasDeHistorico} dias, contra ${emNumero(parecidos.visitas)} dos parecidos.`,
    carrinho: `De ${contar(p.visitas, "visita", "visitas")}, ${emPorcentagem(taxaDeCarrinho(p))} foram para o carrinho, contra ${emPorcentagem(parecidos.taxaDeCarrinho)} dos parecidos.`,
    compra: `Ele foi para o carrinho ${contar(p.carrinhos, "vez", "vezes")} em ${diasDeHistorico} dias e não vendeu nenhuma.`,
  }[resultado.etapa];
  return `${EXPLICACAO_DA_ETAPA[resultado.etapa]} ${numeros}`;
}

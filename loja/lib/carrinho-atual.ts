import { cookies } from "next/headers";
import { cache } from "react";
import { abrirBanco } from "./banco";
import { lerCarrinho, limitePorItem, quantidadeDe } from "./carrinho";
import { fotoPrincipal, precoNoCarrinho } from "./defeitos";
import { juntarFretes } from "./frete";

export const COOKIE_DO_CARRINHO = "carrinho";

export async function lerItensDoCookie() {
  return lerCarrinho((await cookies()).get(COOKIE_DO_CARRINHO)?.value);
}

const buscarVariacoes = (ids: number[]) =>
  abrirBanco().variacao.findMany({
    where: { id: { in: ids }, estoque: { gt: 0 } },
    select: {
      id: true,
      tamanho: true,
      estoque: true,
      produto: {
        select: {
          nome: true,
          slug: true,
          precoCentavos: true,
          freteCentavos: true,
          prazoEntregaDias: true,
          fotos: {
            select: { endereco: true },
            orderBy: { ordem: "asc" },
            take: 1,
          },
          _count: { select: { variacoes: true } },
        },
      },
    },
    orderBy: { id: "asc" },
  });

/**
 * O carrinho com nomes e preços do banco. O cookie guarda só ids e quantidades,
 * então ninguém consegue mudar um preço por ele.
 */
export const obterCarrinho = cache(async () => {
  const itens = await lerItensDoCookie();
  const variacoes =
    itens.length === 0
      ? []
      : await buscarVariacoes(itens.map((i) => i.variacaoId));

  const linhas = variacoes.map(({ id, tamanho, estoque, produto }) => {
    const limite = limitePorItem(estoque);
    const quantidade = Math.min(quantidadeDe(itens, id), limite);
    const foto = produto.fotos[0];
    return {
      variacaoId: id,
      nome: produto.nome,
      slug: produto.slug,
      foto: foto && fotoPrincipal(produto.slug, foto.endereco),
      tamanho: produto._count.variacoes > 1 ? tamanho : null,
      precoCentavos: precoNoCarrinho(produto.slug, produto.precoCentavos),
      quantidade,
      noLimite: quantidade >= limite,
    };
  });
  return {
    linhas,
    unidades: linhas.reduce((soma, l) => soma + l.quantidade, 0),
    totalCentavos: linhas.reduce(
      (soma, l) => soma + l.quantidade * l.precoCentavos,
      0,
    ),
    frete: juntarFretes(
      variacoes.map(({ produto }) => ({
        valorCentavos: produto.freteCentavos,
        prazoDias: produto.prazoEntregaDias,
      })),
    ),
  };
});

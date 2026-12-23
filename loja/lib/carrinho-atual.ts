import { cookies } from "next/headers";
import { cache } from "react";
import { abrirBanco } from "./banco";
import { lerCarrinho, limitePorItem, quantidadeDe } from "./carrinho";

export const COOKIE_DO_CARRINHO = "carrinho";

export async function lerItensDoCookie() {
  return lerCarrinho((await cookies()).get(COOKIE_DO_CARRINHO)?.value);
}

/**
 * O carrinho com nomes e preços do banco. O cookie guarda só ids e quantidades,
 * então ninguém consegue mudar um preço por ele.
 */
export const obterCarrinho = cache(async () => {
  const itens = await lerItensDoCookie();
  if (itens.length === 0) return { linhas: [], unidades: 0, totalCentavos: 0 };

  const variacoes = await abrirBanco().variacao.findMany({
    where: { id: { in: itens.map((i) => i.variacaoId) }, estoque: { gt: 0 } },
    select: {
      id: true,
      tamanho: true,
      estoque: true,
      produto: {
        select: {
          nome: true,
          slug: true,
          precoCentavos: true,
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

  const linhas = variacoes.map(({ id, tamanho, estoque, produto }) => {
    const limite = limitePorItem(estoque);
    const quantidade = Math.min(quantidadeDe(itens, id), limite);
    return {
      variacaoId: id,
      nome: produto.nome,
      slug: produto.slug,
      foto: produto.fotos[0]?.endereco,
      tamanho: produto._count.variacoes > 1 ? tamanho : null,
      precoCentavos: produto.precoCentavos,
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
  };
});

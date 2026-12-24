import { connection } from "next/server";
import { abrirBanco } from "./banco";
import { combina } from "./busca";
import {
  DEFEITOS_SUTIS,
  demorarSeLento,
  estaLigado,
  fotoPrincipal,
  tamanhoTravado,
  temDefeito,
} from "./defeitos";
import type { Ordem } from "./ordem";
import { contarPaginas, PRODUTOS_POR_PAGINA } from "./paginacao";

// O custo do produto nunca entra nas consultas: um cliente não pode vê-lo.
const CAMPOS_DO_CARTAO = {
  nome: true,
  slug: true,
  precoCentavos: true,
  fotos: { select: { endereco: true }, orderBy: { ordem: "asc" }, take: 2 },
  variacoes: { select: { estoque: true } },
} as const;

// O id desempata produtos que entraram no mesmo dia.
const MAIS_NOVOS_PRIMEIRO = [
  { entrouEm: "desc" as const },
  { id: "asc" as const },
];

export async function listarCategorias() {
  await connection();
  return abrirBanco().categoria.findMany({
    select: { nome: true, slug: true },
    orderBy: { id: "asc" },
  });
}

/** As categorias, cada uma com a foto de um produto que ainda não apareceu. */
export async function listarVitrines(menos: string[]) {
  await connection();
  const categorias = await abrirBanco().categoria.findMany({
    select: {
      nome: true,
      slug: true,
      produtos: {
        where: { slug: { notIn: menos } },
        select: { fotos: CAMPOS_DO_CARTAO.fotos },
        orderBy: { id: "desc" },
        take: 1,
      },
    },
    orderBy: { id: "asc" },
  });
  return categorias.map(({ nome, slug, produtos }) => ({
    nome,
    slug,
    foto: produtos[0]?.fotos[0]?.endereco,
  }));
}

const COM_ESTOQUE = { variacoes: { some: { estoque: { gt: 0 } } } };

const NA_ORDEM = {
  novidades: MAIS_NOVOS_PRIMEIRO,
  "menor-preco": [{ precoCentavos: "asc" as const }, { id: "asc" as const }],
  "maior-preco": [{ precoCentavos: "desc" as const }, { id: "asc" as const }],
};

export async function listarNovidades() {
  await connection();
  return abrirBanco().produto.findMany({
    where: COM_ESTOQUE,
    select: CAMPOS_DO_CARTAO,
    orderBy: MAIS_NOVOS_PRIMEIRO,
    take: 4,
  });
}

/** Os campeões de venda de todos os dias com números, sem os já mostrados. */
export async function listarMaisVendidos(menos: string[]) {
  await connection();
  const banco = abrirBanco();
  const vendas = await banco.metricaDiaria.groupBy({
    by: ["produtoId"],
    where: { produto: { ...COM_ESTOQUE, slug: { notIn: menos } } },
    _sum: { vendas: true },
    orderBy: { _sum: { vendas: "desc" } },
    take: 4,
  });
  const ids = vendas.map((v) => v.produtoId);
  const produtos = await banco.produto.findMany({
    where: { id: { in: ids } },
    select: { ...CAMPOS_DO_CARTAO, id: true },
  });
  return produtos.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

/** Quatro produtos das outras categorias, o mais variados possível. */
export async function listarCombinacoes(categoria: string) {
  await connection();
  const categorias = await abrirBanco().categoria.findMany({
    where: { slug: { not: categoria } },
    select: {
      produtos: {
        where: COM_ESTOQUE,
        select: CAMPOS_DO_CARTAO,
        orderBy: { id: "asc" },
        take: 2,
      },
    },
    orderBy: { id: "asc" },
  });
  // Primeiro um de cada categoria, depois o segundo de cada uma.
  return [0, 1]
    .flatMap((i) => categorias.flatMap((c) => c.produtos.slice(i, i + 1)))
    .slice(0, 4);
}

/** Procura no nome do produto e no da categoria. */
export async function buscarProdutos(busca: string) {
  await connection();
  const produtos = await abrirBanco().produto.findMany({
    select: { ...CAMPOS_DO_CARTAO, categoria: { select: { nome: true } } },
    orderBy: MAIS_NOVOS_PRIMEIRO,
  });
  // Com 20 produtos, filtrar aqui é mais simples do que ensinar o PostgreSQL a
  // ignorar acentos. Uma loja grande precisaria de um índice de busca.
  return produtos.filter(
    ({ nome, slug, categoria }) =>
      combina(`${nome} ${categoria.nome}`, busca) &&
      !temDefeito("busca-incompleta", slug),
  );
}

/** Devolve `null` se a categoria ou a página não existir. */
export async function buscarCategoria(
  slug: string,
  pagina: number,
  ordem: Ordem,
) {
  await connection();
  const categoria = await abrirBanco().categoria.findUnique({
    where: { slug },
    select: {
      nome: true,
      slug: true,
      _count: { select: { produtos: true } },
      produtos: {
        where: estaLigado("fora-da-categoria")
          ? { slug: { not: DEFEITOS_SUTIS["fora-da-categoria"] } }
          : {},
        select: CAMPOS_DO_CARTAO,
        orderBy:
          NA_ORDEM[
            ordem === "menor-preco" && estaLigado("ordem-invertida")
              ? "maior-preco"
              : ordem
          ],
        skip: (pagina - 1) * PRODUTOS_POR_PAGINA,
        take: PRODUTOS_POR_PAGINA,
      },
    },
  });
  if (!categoria) return null;

  const { _count, ...dados } = categoria;
  const paginas = contarPaginas(_count.produtos);
  if (pagina > paginas) return null;
  return { ...dados, total: _count.produtos, paginas };
}

export type ProdutoDoCartao = Awaited<
  ReturnType<typeof listarNovidades>
>[number];

/** Devolve `null` se o produto não existir. */
export async function buscarProduto(slug: string) {
  await connection();
  await demorarSeLento(slug);
  const produto = await abrirBanco().produto.findUnique({
    where: { slug },
    select: {
      nome: true,
      descricao: true,
      precoCentavos: true,
      tabelaMedidas: true,
      categoria: { select: { nome: true, slug: true } },
      fotos: { select: { endereco: true }, orderBy: { ordem: "asc" } },
      variacoes: {
        select: { id: true, tamanho: true, estoque: true },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!produto) return null;

  const { fotos, variacoes, ...dados } = produto;
  return {
    ...dados,
    fotos: fotos.map(({ endereco }, i) =>
      i === 0 ? fotoPrincipal(slug, endereco) : endereco,
    ),
    // O cliente vê se há estoque, mas não quantas peças.
    tamanhos: variacoes.map(({ id, tamanho, estoque }) => ({
      id,
      nome: tamanho,
      disponivel: estoque > 0 && !temDefeito("esgotado-com-estoque", slug),
      travado: tamanhoTravado(slug, tamanho),
    })),
  };
}

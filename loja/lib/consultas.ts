import { connection } from "next/server";
import { abrirBanco } from "./banco";
import { combina } from "./busca";
import {
  demorarSeLento,
  fotoPrincipal,
  tamanhoTravado,
  temDefeito,
} from "./defeitos";
import { contarPaginas, PRODUTOS_POR_PAGINA } from "./paginacao";

// O custo do produto nunca entra nas consultas: um cliente não pode vê-lo.
const CAMPOS_DO_CARTAO = {
  nome: true,
  slug: true,
  precoCentavos: true,
  fotos: { select: { endereco: true }, orderBy: { ordem: "asc" }, take: 1 },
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

export async function listarNovidades() {
  await connection();
  return abrirBanco().produto.findMany({
    where: { variacoes: { some: { estoque: { gt: 0 } } } },
    select: CAMPOS_DO_CARTAO,
    orderBy: MAIS_NOVOS_PRIMEIRO,
    take: 4,
  });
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
export async function buscarCategoria(slug: string, pagina: number) {
  await connection();
  const categoria = await abrirBanco().categoria.findUnique({
    where: { slug },
    select: {
      nome: true,
      slug: true,
      _count: { select: { produtos: true } },
      produtos: {
        select: CAMPOS_DO_CARTAO,
        orderBy: MAIS_NOVOS_PRIMEIRO,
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
      disponivel: estoque > 0,
      travado: tamanhoTravado(slug, tamanho),
    })),
  };
}

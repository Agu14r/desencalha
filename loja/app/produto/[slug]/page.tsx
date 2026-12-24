import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ErroDeCodigo } from "@/componentes/erro-de-codigo";
import { FormularioDeCompra } from "@/componentes/formulario-de-compra";
import { GaleriaDeFotos } from "@/componentes/galeria-de-fotos";
import { GradeDeProdutos } from "@/componentes/grade-de-produtos";
import { TabelaDeMedidas } from "@/componentes/tabela-de-medidas";
import { buscarProduto, listarCombinacoes } from "@/lib/consultas";
import { temDefeito } from "@/lib/defeitos";
import { formatarPreco } from "@/lib/formatos";

type Props = PageProps<"/produto/[slug]">;

// O título e a página precisam dos mesmos dados: cache() busca uma vez só.
const buscarUmaVez = cache(buscarProduto);

async function carregar({ params }: Props) {
  const produto = await buscarUmaVez((await params).slug);
  if (!produto) notFound();
  return produto;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { nome, descricao } = await carregar(props);
  return { title: nome, description: descricao };
}

export default async function PaginaDoProduto(props: Props) {
  const { slug } = await props.params;
  const produto = await carregar(props);
  const combinacoes = await listarCombinacoes(produto.categoria.slug);

  return (
    <>
      <article className="produto">
        <GaleriaDeFotos
          slug={slug}
          nome={produto.nome}
          fotos={produto.fotos}
          esticada={temDefeito("foto-esticada", slug)}
        />
        <div className="produto-dados">
          <Link
            href={`/categoria/${produto.categoria.slug}`}
            className="produto-categoria"
          >
            {produto.categoria.nome}
          </Link>
          <h1>
            {temDefeito("nome-errado", slug)
              ? "Vestido listrado"
              : produto.nome}
          </h1>
          <p
            className={
              temDefeito("preco-invisivel", slug)
                ? "produto-preco cor-do-fundo"
                : "produto-preco"
            }
          >
            {formatarPreco(produto.precoCentavos)}
          </p>
          {!temDefeito("descricao-vazia", slug) && <p>{produto.descricao}</p>}
          <FormularioDeCompra
            produto={{
              nome: produto.nome,
              foto: produto.fotos[0],
              precoCentavos: produto.precoCentavos,
            }}
            tamanhos={produto.tamanhos}
            escondido={temDefeito("botao-escondido-no-celular", slug)}
            coberto={temDefeito("botao-coberto", slug)}
            desativado={temDefeito("comprar-desativado", slug)}
            falhaAoClicar={temDefeito("erro-ao-clicar", slug)}
          />
          {temDefeito("erro-de-codigo", slug) && <ErroDeCodigo />}
          {produto.tabelaMedidas && (
            <TabelaDeMedidas
              texto={
                temDefeito("medidas-trocadas", slug)
                  ? "37: 24,5 cm | 38: 25 cm | 39: 26 cm"
                  : produto.tabelaMedidas
              }
            />
          )}
        </div>
      </article>
      <section className="secao">
        <h2>Combina com</h2>
        <GradeDeProdutos produtos={combinacoes} />
      </section>
    </>
  );
}

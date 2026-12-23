import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { GradeDeProdutos } from "@/componentes/grade-de-produtos";
import { Paginacao } from "@/componentes/paginacao";
import { buscarCategoria } from "@/lib/consultas";
import { lerPagina } from "@/lib/paginacao";

type Props = PageProps<"/categoria/[slug]">;

// O título e a página precisam dos mesmos dados: cache() busca uma vez só.
const buscarUmaVez = cache(buscarCategoria);

async function carregar({ params, searchParams }: Props) {
  const { slug } = await params;
  const pagina = lerPagina((await searchParams).pagina);
  const categoria = pagina && (await buscarUmaVez(slug, pagina));
  if (!categoria) notFound();
  return { categoria, pagina };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { categoria } = await carregar(props);
  return { title: categoria.nome };
}

export default async function PaginaDaCategoria(props: Props) {
  const { categoria, pagina } = await carregar(props);
  return (
    <>
      <h1>{categoria.nome}</h1>
      <p className="contagem">{categoria.total} produtos</p>
      <GradeDeProdutos produtos={categoria.produtos} />
      <Paginacao
        endereco={`/categoria/${categoria.slug}`}
        pagina={pagina}
        paginas={categoria.paginas}
      />
    </>
  );
}

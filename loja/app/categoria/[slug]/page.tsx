import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { GradeDeProdutos } from "@/componentes/grade-de-produtos";
import { OrdenarPor } from "@/componentes/ordenar-por";
import { Paginacao } from "@/componentes/paginacao";
import { buscarCategoria } from "@/lib/consultas";
import { estaLigado } from "@/lib/defeitos";
import { lerOrdem } from "@/lib/ordem";
import { lerPagina } from "@/lib/paginacao";

type Props = PageProps<"/categoria/[slug]">;

// O título e a página precisam dos mesmos dados: cache() busca uma vez só.
const buscarUmaVez = cache(buscarCategoria);

async function carregar({ params, searchParams }: Props) {
  const { slug } = await params;
  const busca = await searchParams;
  const pagina = lerPagina(busca.pagina);
  const ordem = lerOrdem(busca.ordem);
  const categoria = pagina && (await buscarUmaVez(slug, pagina, ordem));
  if (!categoria) notFound();
  return { categoria, pagina, ordem };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { categoria } = await carregar(props);
  return { title: categoria.nome };
}

export default async function PaginaDaCategoria(props: Props) {
  const { categoria, pagina, ordem } = await carregar(props);
  const endereco = `/categoria/${categoria.slug}`;
  return (
    <>
      <header className="titulo-da-lista">
        <h1>{categoria.nome}</h1>
        <p>
          {categoria.total}
          {!estaLigado("contagem-sem-palavra") && " produtos"}
        </p>
        <OrdenarPor endereco={endereco} ordem={ordem} />
      </header>
      <GradeDeProdutos produtos={categoria.produtos} />
      <Paginacao
        endereco={endereco}
        pagina={pagina}
        paginas={categoria.paginas}
        ordem={ordem}
      />
    </>
  );
}

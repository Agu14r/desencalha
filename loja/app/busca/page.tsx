import type { Metadata } from "next";
import { Categorias } from "@/componentes/categorias";
import { GradeDeProdutos } from "@/componentes/grade-de-produtos";
import { lerBusca } from "@/lib/busca";
import { buscarProdutos } from "@/lib/consultas";
import { estaLigado } from "@/lib/defeitos";

export const metadata: Metadata = { title: "Busca" };

export default async function PaginaDeBusca({
  searchParams,
}: PageProps<"/busca">) {
  const busca = lerBusca((await searchParams).q);
  if (!busca) {
    return (
      <>
        <h1>Busca</h1>
        <p className="contagem">
          Digite o nome de um produto no campo de busca.
        </p>
        <Categorias />
      </>
    );
  }

  const produtos = await buscarProdutos(busca);
  return (
    <>
      <h1>Resultados para “{busca}”</h1>
      <p className="contagem">
        {produtos.length === 0
          ? !estaLigado("busca-sem-aviso") &&
            "Nenhum produto encontrado. Tente uma palavra mais curta ou veja as categorias."
          : produtos.length === 1
            ? "1 produto"
            : `${produtos.length} produtos`}
      </p>
      {produtos.length === 0 ? (
        <Categorias />
      ) : (
        <GradeDeProdutos produtos={produtos} />
      )}
    </>
  );
}

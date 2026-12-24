import { Capa } from "@/componentes/capa";
import { Categorias } from "@/componentes/categorias";
import { GradeDeProdutos } from "@/componentes/grade-de-produtos";
import { IconeCamiseta, IconeCerto, IconeEntrega } from "@/componentes/icones";
import { listarMaisVendidos, listarNovidades } from "@/lib/consultas";
import { estaLigado } from "@/lib/defeitos";

export default async function PaginaInicial() {
  const novidades = await listarNovidades();
  const maisVendidos = await listarMaisVendidos(novidades.map((p) => p.slug));
  return (
    <>
      <Capa />
      <Categorias menos={[...novidades, ...maisVendidos].map((p) => p.slug)} />
      <section className="secao">
        <h2>Novidades</h2>
        <GradeDeProdutos produtos={novidades} />
      </section>
      <section className="secao">
        <h2>Mais vendidos</h2>
        <GradeDeProdutos
          produtos={estaLigado("vitrine-vazia") ? [] : maisVendidos}
        />
      </section>
      <ul className="garantias">
        <li>
          <IconeEntrega />
          <strong>Frete antes de pagar</strong>
          Calcule com o seu CEP, direto no carrinho.
        </li>
        <li>
          <IconeCamiseta />
          <strong>Combina com</strong>
          Cada produto mostra outros que vão bem com ele.
        </li>
        <li>
          <IconeCerto />
          <strong>Só de demonstração</strong>
          Compre à vontade: nada é cobrado nem entregue.
        </li>
      </ul>
    </>
  );
}

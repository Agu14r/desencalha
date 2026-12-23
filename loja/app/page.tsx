import { GradeDeProdutos } from "@/componentes/grade-de-produtos";
import { listarNovidades } from "@/lib/consultas";

export default async function PaginaInicial() {
  const novidades = await listarNovidades();
  return (
    <>
      <section className="abertura">
        <h1>Roupa boa de usar todo dia</h1>
        <p>Vestidos, camisetas, tênis e bolsas que combinam entre si.</p>
      </section>
      <section>
        <h2>Novidades</h2>
        <GradeDeProdutos produtos={novidades} />
      </section>
    </>
  );
}

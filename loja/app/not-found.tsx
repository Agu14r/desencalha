import Link from "next/link";
import { Horizonte } from "@/componentes/sol";
import { estaLigado } from "@/lib/defeitos";

export default function NaoEncontrada() {
  return (
    <section className="cena">
      <Horizonte altura={0.25} />
      <h1>Página não encontrada</h1>
      <p>O sol já se pôs por aqui: o endereço pode ter mudado.</p>
      {estaLigado("perdido-sem-saida") ? (
        <a className="botao">Voltar para o início</a>
      ) : (
        <Link href="/" className="botao">
          Voltar para o início
        </Link>
      )}
    </section>
  );
}

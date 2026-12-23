import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <section className="abertura">
      <h1>Página não encontrada</h1>
      <p>
        O endereço pode ter mudado. <Link href="/">Voltar para o início</Link>
      </p>
    </section>
  );
}

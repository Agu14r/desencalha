import type { Metadata } from "next";

export const metadata: Metadata = { title: "Trocas e devoluções" };

export default function Trocas() {
  return (
    <section className="abertura">
      <h1>Trocas e devoluções</h1>
      <p>
        Em uma loja de verdade, aqui estariam os prazos e as regras de troca.
        Como nada é vendido, não há o que devolver.
      </p>
    </section>
  );
}

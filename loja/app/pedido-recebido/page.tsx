import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pedido recebido" };

export default function PedidoRecebido() {
  return (
    <section className="abertura">
      <h1>Pedido recebido</h1>
      <p>
        Foi só uma simulação: nada será cobrado nem entregue.{" "}
        <Link href="/">Voltar para o início</Link>
      </p>
    </section>
  );
}

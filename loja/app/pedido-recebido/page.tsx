import type { Metadata } from "next";
import Link from "next/link";
import { PassosDaCompra } from "@/componentes/passos-da-compra";
import { Horizonte } from "@/componentes/sol";

export const metadata: Metadata = { title: "Pedido recebido" };

export default function PedidoRecebido() {
  return (
    <>
      <PassosDaCompra atual={3} />
      <section className="cena">
        <Horizonte altura={1} />
        <h1>Pedido recebido</h1>
        <p>Foi só uma simulação: nada será cobrado nem entregue.</p>
        <Link href="/" className="botao">
          Voltar para o início
        </Link>
      </section>
    </>
  );
}

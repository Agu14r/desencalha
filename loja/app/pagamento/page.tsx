import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoDeFinalizar } from "@/componentes/botao-de-finalizar";
import { PassosDaCompra } from "@/componentes/passos-da-compra";
import { finalizarPedido } from "@/lib/acoes";
import { obterCarrinho } from "@/lib/carrinho-atual";
import { estaLigado, temDefeito } from "@/lib/defeitos";
import { formatarPreco } from "@/lib/formatos";

export const metadata: Metadata = { title: "Pagamento" };

export default async function PaginaDePagamento() {
  const { linhas, totalCentavos, frete: certo } = await obterCarrinho();
  const maior = linhas.some((l) =>
    temDefeito("frete-maior-no-pagamento", l.slug),
  );
  const frete = {
    ...certo,
    valorCentavos: certo.valorCentavos + (maior ? 1000 : 0),
  };
  if (linhas.length === 0) redirect("/carrinho");

  return (
    <div className="pagamento">
      <PassosDaCompra atual={2} />
      <h1>Pagamento</h1>
      <p className="aviso">
        Isto é uma simulação. Nada será cobrado nem entregue, e a loja não pede
        nenhum dado seu.
      </p>
      <dl className="valores">
        {linhas.map((linha) => (
          <div key={linha.variacaoId}>
            <dt>
              {linha.foto && (
                <Image src={linha.foto} alt="" width={48} height={60} />
              )}
              {linha.quantidade} × {linha.nome}
              {linha.tamanho && `, tamanho ${linha.tamanho}`}
            </dt>
            <dd>{formatarPreco(linha.quantidade * linha.precoCentavos)}</dd>
          </div>
        ))}
        <div>
          <dt>Frete, em até {frete.prazoDias} dias úteis</dt>
          <dd>{formatarPreco(frete.valorCentavos)}</dd>
        </div>
        <div className="valores-total">
          <dt>Total</dt>
          <dd>{formatarPreco(totalCentavos + frete.valorCentavos)}</dd>
        </div>
      </dl>
      <form action={finalizarPedido}>
        <BotaoDeFinalizar />
      </form>
      <p>
        <Link
          href={estaLigado("volta-quebrada") ? "/meu-carrinho" : "/carrinho"}
        >
          Voltar para o carrinho
        </Link>
      </p>
    </div>
  );
}

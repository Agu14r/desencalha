import Link from "next/link";
import { estaLigado } from "@/lib/defeitos";
import { IconeSacola } from "./icones";

export function LinkDoCarrinho({ unidades }: { unidades: number }) {
  return (
    <Link
      href="/carrinho"
      className="link-carrinho"
      aria-label={`Carrinho (${unidades})`}
    >
      <IconeSacola />
      {/* A key refaz o número quando ele muda, e a animação roda de novo. */}
      {unidades > 0 && !estaLigado("icone-sem-numero") && (
        <span key={unidades} className="link-carrinho-numero">
          {unidades}
        </span>
      )}
    </Link>
  );
}

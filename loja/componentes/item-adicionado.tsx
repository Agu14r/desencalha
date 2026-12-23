"use client";

import Image from "next/image";
import Link from "next/link";
import { formatarPreco } from "@/lib/formatos";
import { IconeCerto, IconeFechar } from "./icones";

export interface ProdutoAdicionado {
  nome: string;
  foto: string | undefined;
  precoCentavos: number;
}

interface Props {
  produto: ProdutoAdicionado;
  tamanho: string | undefined;
  aoFechar: () => void;
}

/** Desliza no canto da tela e não tranca a página: dá para seguir comprando. */
export function ItemAdicionado({ produto, tamanho, aoFechar }: Props) {
  return (
    <div className="adicionado">
      <p className="adicionado-titulo">
        <IconeCerto /> Adicionado ao carrinho
      </p>
      <button
        type="button"
        className="adicionado-fechar"
        aria-label="Fechar aviso"
        onClick={aoFechar}
      >
        <IconeFechar />
      </button>
      {produto.foto && (
        <Image src={produto.foto} alt="" width={72} height={90} />
      )}
      <p>
        <strong>{produto.nome}</strong>
        {tamanho && <span>Tamanho {tamanho}</span>}
        <span>{formatarPreco(produto.precoCentavos)}</span>
      </p>
      <div className="adicionado-botoes">
        <Link href="/carrinho" className="botao">
          Ver carrinho
        </Link>
        <button type="button" className="botao claro" onClick={aoFechar}>
          Continuar comprando
        </button>
      </div>
    </div>
  );
}

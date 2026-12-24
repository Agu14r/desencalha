import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { ProdutoDoCartao } from "@/lib/consultas";
import { fotoPrincipal, precoNaLista, temDefeito } from "@/lib/defeitos";
import { formatarPreco } from "@/lib/formatos";

/** Um produto só pode aparecer uma vez por página: a foto dele tem um nome. */
export function GradeDeProdutos({ produtos }: { produtos: ProdutoDoCartao[] }) {
  return (
    <ul className="grade">
      {produtos.map((produto, i) => {
        const [foto, outra] = produto.fotos;
        const esgotado =
          temDefeito("selo-falso", produto.slug) ||
          produto.variacoes.every((v) => v.estoque === 0);
        return (
          <li key={produto.slug}>
            <Link href={`/produto/${produto.slug}`} className="cartao">
              {/* A foto do cartão cresce até virar a foto da página. */}
              <ViewTransition
                name={`foto-${produto.slug}`}
                share="foto"
                default="none"
              >
                <span className="cartao-foto">
                  {foto && (
                    <Image
                      src={fotoPrincipal(produto.slug, foto.endereco)}
                      alt=""
                      width={400}
                      height={500}
                      loading={i < 4 ? "eager" : "lazy"}
                    />
                  )}
                  {outra && (
                    <Image
                      className="cartao-outra"
                      src={outra.endereco}
                      alt=""
                      width={400}
                      height={500}
                    />
                  )}
                  {esgotado && <span className="selo">Esgotado</span>}
                </span>
              </ViewTransition>
              <span className="cartao-nome">{produto.nome}</span>
              <span className="cartao-preco">
                {formatarPreco(
                  precoNaLista(produto.slug, produto.precoCentavos),
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

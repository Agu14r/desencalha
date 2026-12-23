import Image from "next/image";
import Link from "next/link";
import type { ProdutoDoCartao } from "@/lib/consultas";
import { fotoPrincipal } from "@/lib/defeitos";
import { formatarPreco } from "@/lib/formatos";

export function GradeDeProdutos({ produtos }: { produtos: ProdutoDoCartao[] }) {
  return (
    <ul className="grade">
      {produtos.map((produto) => {
        const foto = produto.fotos[0];
        const esgotado = produto.variacoes.every((v) => v.estoque === 0);
        return (
          <li key={produto.slug}>
            <Link href={`/produto/${produto.slug}`} className="cartao">
              <span className="cartao-foto">
                {foto && (
                  <Image
                    src={fotoPrincipal(produto.slug, foto.endereco)}
                    alt=""
                    width={400}
                    height={500}
                  />
                )}
                {esgotado && <span className="selo">Esgotado</span>}
              </span>
              <span className="cartao-nome">{produto.nome}</span>
              <span className="cartao-preco">
                {formatarPreco(produto.precoCentavos)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

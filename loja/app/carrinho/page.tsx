import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalculoDeFrete } from "@/componentes/calculo-de-frete";
import { EsvaziarAoRecarregar } from "@/componentes/esvaziar-ao-recarregar";
import { PassosDaCompra } from "@/componentes/passos-da-compra";
import { Horizonte } from "@/componentes/sol";
import { mudarQuantidade, removerDoCarrinho } from "@/lib/acoes";
import { obterCarrinho } from "@/lib/carrinho-atual";
import { estaLigado, temDefeito } from "@/lib/defeitos";
import { formatarPreco } from "@/lib/formatos";

export const metadata: Metadata = { title: "Carrinho" };

export default async function PaginaDoCarrinho() {
  const { linhas, totalCentavos } = await obterCarrinho();
  if (linhas.length === 0) {
    return (
      <section className="cena">
        <Horizonte altura={0.5} />
        <h1>Seu carrinho está vazio</h1>
        <p>O que você escolher aparece aqui.</p>
        <Link href="/" className="botao">
          Ver as novidades
        </Link>
      </section>
    );
  }

  return (
    <div className="pagina-do-carrinho">
      {estaLigado("esvazia-ao-recarregar") && <EsvaziarAoRecarregar />}
      <PassosDaCompra atual={1} />
      <h1>Carrinho</h1>
      <ul
        className={estaLigado("carrinho-largo") ? "carrinho largo" : "carrinho"}
      >
        {linhas.map((linha) => {
          const descricao = linha.tamanho
            ? `${linha.nome}, tamanho ${linha.tamanho}`
            : linha.nome;
          return (
            <li key={linha.variacaoId}>
              {linha.foto && (
                <Image src={linha.foto} alt="" width={96} height={120} />
              )}
              <div className="carrinho-item">
                <Link href={`/produto/${linha.slug}`}>{linha.nome}</Link>
                {linha.tamanho &&
                  !temDefeito("carrinho-sem-tamanho", linha.slug) && (
                    <span>Tamanho {linha.tamanho}</span>
                  )}
                <span>{formatarPreco(linha.precoCentavos)} cada</span>
                <form action={removerDoCarrinho}>
                  <input
                    type="hidden"
                    name="variacao"
                    value={linha.variacaoId}
                  />
                  <button
                    type="submit"
                    className="botao-texto"
                    aria-label={`Remover ${descricao}`}
                  >
                    Remover
                  </button>
                </form>
              </div>
              <form
                action={mudarQuantidade}
                className="quantidade"
                role="group"
                aria-label={`Quantidade de ${descricao}`}
              >
                <input type="hidden" name="variacao" value={linha.variacaoId} />
                <button
                  type="submit"
                  name="quantidade"
                  value={linha.quantidade - 1}
                  disabled={linha.quantidade === 1}
                  aria-label="Diminuir"
                >
                  −
                </button>
                <output>{linha.quantidade}</output>
                <button
                  type="submit"
                  name="quantidade"
                  value={
                    linha.quantidade +
                    (temDefeito("quantidade-parada", linha.slug) ? 0 : 1)
                  }
                  disabled={linha.noLimite}
                  aria-label="Aumentar"
                >
                  +
                </button>
              </form>
              <strong className="carrinho-valor">
                {formatarPreco(linha.quantidade * linha.precoCentavos)}
              </strong>
            </li>
          );
        })}
      </ul>
      {/* A key apaga o frete calculado quando os itens do carrinho mudam. */}
      <CalculoDeFrete
        key={linhas.map((l) => l.variacaoId).join()}
        totalCentavos={totalCentavos}
        semFrete={estaLigado("total-sem-frete")}
      />
    </div>
  );
}

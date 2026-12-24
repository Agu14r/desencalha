import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/instrument-sans/wght.css";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconeBusca } from "@/componentes/icones";
import { LinkDoCarrinho } from "@/componentes/link-do-carrinho";
import { MenuDeCategorias } from "@/componentes/menu-de-categorias";
import { Marca } from "@/componentes/sol";
import { TAMANHO_MAXIMO_DA_BUSCA } from "@/lib/busca";
import { obterCarrinho } from "@/lib/carrinho-atual";
import { listarCategorias } from "@/lib/consultas";
import { enderecoDasTrocas, estaLigado } from "@/lib/defeitos";
import "./estilos.css";

export const metadata: Metadata = {
  title: { default: "Loja Aurora", template: "%s | Loja Aurora" },
  description: "Roupas e acessórios para o dia a dia.",
};

export default async function Layout({ children }: { children: ReactNode }) {
  const [categorias, { unidades }] = await Promise.all([
    listarCategorias(),
    obterCarrinho(),
  ]);
  return (
    <html lang="pt-BR">
      <body>
        <header
          className={
            estaLigado("menu-escondido-no-celular")
              ? "cabecalho sem-menu"
              : "cabecalho"
          }
        >
          <Link href="/" className="marca">
            <Marca />
          </Link>
          <MenuDeCategorias
            categorias={categorias}
            trocado={estaLigado("menu-trocado")}
          />
          <Form action="/busca" role="search" className="busca">
            <input
              type="search"
              name="q"
              aria-label="Buscar produtos"
              placeholder="Buscar produtos"
              maxLength={TAMANHO_MAXIMO_DA_BUSCA}
              required
            />
            <button
              type={estaLigado("lupa-parada") ? "button" : "submit"}
              aria-label="Buscar"
            >
              <IconeBusca />
            </button>
          </Form>
          <LinkDoCarrinho unidades={unidades} />
        </header>
        <main>{children}</main>
        <footer className="rodape">
          <p>Loja de demonstração. Nada aqui está à venda de verdade.</p>
          <Link href={enderecoDasTrocas()} prefetch={false}>
            Trocas e devoluções
          </Link>
        </footer>
        {/* O Navigg, o robô da loja. Só aparece para quem tem a chave. */}
        {process.env.PAINEL_URL && (
          <script async src={`${process.env.PAINEL_URL}/robo.js`} />
        )}
      </body>
    </html>
  );
}

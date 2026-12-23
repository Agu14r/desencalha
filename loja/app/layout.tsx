import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { TAMANHO_MAXIMO_DA_BUSCA } from "@/lib/busca";
import { obterCarrinho } from "@/lib/carrinho-atual";
import { listarCategorias } from "@/lib/consultas";
import { enderecoDasTrocas } from "@/lib/defeitos";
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
        <header className="cabecalho">
          <Link href="/" className="marca">
            Aurora
          </Link>
          <nav aria-label="Categorias">
            {categorias.map(({ nome, slug }) => (
              <Link key={slug} href={`/categoria/${slug}`}>
                {nome}
              </Link>
            ))}
          </nav>
          <Form action="/busca" role="search" className="busca">
            <input
              type="search"
              name="q"
              aria-label="Buscar produtos"
              placeholder="Buscar produtos"
              maxLength={TAMANHO_MAXIMO_DA_BUSCA}
              required
            />
            <button type="submit">Buscar</button>
          </Form>
          <Link href="/carrinho" className="link-carrinho">
            Carrinho ({unidades})
          </Link>
        </header>
        <main>{children}</main>
        <footer className="rodape">
          <p>Loja de demonstração. Nada aqui está à venda de verdade.</p>
          <Link href={enderecoDasTrocas()} prefetch={false}>
            Trocas e devoluções
          </Link>
        </footer>
        {/* O robô do Desencalha. Só aparece para quem tem a chave. */}
        {process.env.PAINEL_URL && (
          <script async src={`${process.env.PAINEL_URL}/robo.js`} />
        )}
      </body>
    </html>
  );
}

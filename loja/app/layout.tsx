import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { listarCategorias } from "@/lib/consultas";
import "./estilos.css";

export const metadata: Metadata = {
  title: { default: "Loja Aurora", template: "%s | Loja Aurora" },
  description: "Roupas e acessórios para o dia a dia.",
};

export default async function Layout({ children }: { children: ReactNode }) {
  const categorias = await listarCategorias();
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
        </header>
        <main>{children}</main>
        <footer className="rodape">
          Loja de demonstração. Nada aqui está à venda de verdade.
        </footer>
      </body>
    </html>
  );
}

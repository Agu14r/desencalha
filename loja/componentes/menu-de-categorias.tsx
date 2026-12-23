"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Props {
  categorias: { nome: string; slug: string }[];
}

export function MenuDeCategorias({ categorias }: Props) {
  const caminho = usePathname();
  return (
    <nav aria-label="Categorias">
      {categorias.map(({ nome, slug }) => {
        const endereco = `/categoria/${slug}`;
        return (
          <Link
            key={slug}
            href={endereco}
            aria-current={caminho === endereco ? "page" : undefined}
          >
            {nome}
          </Link>
        );
      })}
    </nav>
  );
}

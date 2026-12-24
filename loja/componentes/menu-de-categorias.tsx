"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Props {
  categorias: { nome: string; slug: string }[];
  /** Defeito de propósito: o último link abre a primeira categoria. */
  trocado: boolean;
}

export function MenuDeCategorias({ categorias, trocado }: Props) {
  const caminho = usePathname();
  return (
    <nav aria-label="Categorias">
      {categorias.map(({ nome, slug }, i) => {
        const errado = trocado && i === categorias.length - 1;
        const endereco = `/categoria/${errado ? categorias[0]?.slug : slug}`;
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

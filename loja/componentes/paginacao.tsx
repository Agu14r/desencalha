import Link from "next/link";
import { enderecoDaPagina, type Ordem } from "@/lib/ordem";

interface Props {
  endereco: string;
  pagina: number;
  paginas: number;
  ordem: Ordem;
}

export function Paginacao({ endereco, pagina, paginas, ordem }: Props) {
  if (paginas === 1) return null;
  return (
    <nav className="paginacao" aria-label="Páginas">
      {Array.from({ length: paginas }, (_, i) => i + 1).map((numero) => (
        <Link
          key={numero}
          href={enderecoDaPagina(endereco, numero, ordem)}
          aria-label={`Página ${numero}`}
          aria-current={numero === pagina ? "page" : undefined}
        >
          {numero}
        </Link>
      ))}
    </nav>
  );
}

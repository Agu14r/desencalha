import Link from "next/link";

interface Props {
  endereco: string;
  pagina: number;
  paginas: number;
}

export function Paginacao({ endereco, pagina, paginas }: Props) {
  if (paginas === 1) return null;
  return (
    <nav className="paginacao" aria-label="Páginas">
      {Array.from({ length: paginas }, (_, i) => i + 1).map((numero) => (
        <Link
          key={numero}
          href={numero === 1 ? endereco : `${endereco}?pagina=${numero}`}
          aria-label={`Página ${numero}`}
          aria-current={numero === pagina ? "page" : undefined}
        >
          {numero}
        </Link>
      ))}
    </nav>
  );
}

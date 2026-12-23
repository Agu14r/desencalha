import Image from "next/image";
import Link from "next/link";
import { listarVitrines } from "@/lib/consultas";

export async function Categorias({ menos = [] }: { menos?: string[] }) {
  const vitrines = await listarVitrines(menos);
  return (
    <ul className="categorias">
      {vitrines.map(({ nome, slug, foto }) => (
        <li key={slug}>
          <Link href={`/categoria/${slug}`}>
            <span className="categorias-arco">
              {foto && <Image src={foto} alt="" width={400} height={500} />}
            </span>
            {nome}
          </Link>
        </li>
      ))}
    </ul>
  );
}

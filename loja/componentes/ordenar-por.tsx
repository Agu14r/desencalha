"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ORDENS, type Ordem } from "@/lib/ordem";

/** Trocar a ordem volta para a primeira página. */
export function OrdenarPor({
  endereco,
  ordem,
}: {
  endereco: string;
  ordem: Ordem;
}) {
  const router = useRouter();
  const [trocando, trocar] = useTransition();
  return (
    <label className="ordenar" aria-busy={trocando}>
      Ordenar por
      <select
        value={ordem}
        onChange={({ target }) =>
          trocar(() => router.push(`${endereco}?ordem=${target.value}`))
        }
      >
        {Object.entries(ORDENS).map(([valor, nome]) => (
          <option key={valor} value={valor}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  );
}

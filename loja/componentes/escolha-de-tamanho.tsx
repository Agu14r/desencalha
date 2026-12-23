"use client";

import { useState } from "react";

export interface Tamanho {
  id: number;
  nome: string;
  disponivel: boolean;
  /** Defeito de propósito: o tamanho não responde ao clique. */
  travado: boolean;
}

export function EscolhaDeTamanho({ tamanhos }: { tamanhos: Tamanho[] }) {
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const nome = tamanhos.find((t) => t.id === escolhido)?.nome;

  return (
    <fieldset className="tamanhos">
      <legend>Tamanho{nome && `: ${nome}`}</legend>
      <div className="tamanhos-opcoes">
        {tamanhos.map((tamanho) => (
          <label key={tamanho.id}>
            <input
              type="radio"
              name="variacao"
              value={tamanho.id}
              checked={tamanho.id === escolhido}
              disabled={!tamanho.disponivel}
              onChange={() => {
                if (!tamanho.travado) setEscolhido(tamanho.id);
              }}
            />
            <span>{tamanho.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

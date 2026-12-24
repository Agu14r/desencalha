"use client";

import { useState } from "react";

export interface Tamanho {
  id: number;
  nome: string;
  disponivel: boolean;
  /** Defeito de propósito: o tamanho não responde ao clique. */
  travado: boolean;
}

interface Props {
  tamanhos: Tamanho[];
  falhaAoClicar: boolean;
}

export function EscolhaDeTamanho({ tamanhos, falhaAoClicar }: Props) {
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
                if (falhaAoClicar) throw new Error("medidas is not defined");
              }}
            />
            <span>{tamanho.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

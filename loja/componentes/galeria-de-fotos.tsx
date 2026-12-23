"use client";

import Image from "next/image";
import { useState } from "react";

export function GaleriaDeFotos({
  nome,
  fotos,
}: {
  nome: string;
  fotos: string[];
}) {
  const [escolhida, setEscolhida] = useState(0);
  const foto = fotos[escolhida];
  if (!foto) return null;

  return (
    <div className="galeria">
      <Image
        className="galeria-principal"
        src={foto}
        alt={`${nome}, foto ${escolhida + 1} de ${fotos.length}`}
        width={800}
        height={1000}
        loading="eager"
      />
      {fotos.length > 1 && (
        <div className="galeria-miniaturas" role="group" aria-label="Fotos">
          {fotos.map((endereco, i) => (
            <button
              key={endereco}
              type="button"
              aria-label={`Ver foto ${i + 1}`}
              aria-pressed={i === escolhida}
              onClick={() => setEscolhida(i)}
            >
              <Image src={endereco} alt="" width={80} height={100} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

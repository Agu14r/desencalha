"use client";

import Image from "next/image";
import { useRef, useState, ViewTransition, type PointerEvent } from "react";
import { IconeSeta } from "./icones";

interface Props {
  slug: string;
  nome: string;
  fotos: string[];
  /** Defeito de propósito: a foto principal perde a proporção. */
  esticada: boolean;
}

export function GaleriaDeFotos({ slug, nome, fotos, esticada }: Props) {
  const [escolhida, setEscolhida] = useState(0);
  const inicio = useRef(0);
  const foto = fotos[escolhida];
  if (!foto) return null;

  const passar = (quanto: number) =>
    setEscolhida((i) => (i + quanto + fotos.length) % fotos.length);

  // Com o dedo, arrastar para o lado troca a foto.
  function soltar({ pointerType, clientX }: PointerEvent) {
    const andou = clientX - inicio.current;
    if (pointerType !== "mouse" && Math.abs(andou) > 40) {
      passar(andou > 0 ? -1 : 1);
    }
  }

  // A lupa aproxima o ponto em que o mouse está. Com o dedo, ela não aparece.
  function mirar(evento: PointerEvent<HTMLDivElement>) {
    const { left, top, width, height } =
      evento.currentTarget.getBoundingClientRect();
    const { style } = evento.currentTarget;
    style.setProperty("--x", `${((evento.clientX - left) / width) * 100}%`);
    style.setProperty("--y", `${((evento.clientY - top) / height) * 100}%`);
  }

  return (
    <div className="galeria">
      <ViewTransition name={`foto-${slug}`} share="foto" default="none">
        <div className="galeria-principal">
          <div
            className="galeria-lupa"
            onPointerMove={mirar}
            onPointerDown={({ clientX }) => {
              inicio.current = clientX;
            }}
            onPointerUp={soltar}
          >
            <Image
              key={foto}
              src={foto}
              alt={`${nome}, foto ${escolhida + 1} de ${fotos.length}`}
              width={800}
              height={1000}
              loading="eager"
              fetchPriority="high"
              className={esticada ? "esticada" : undefined}
            />
          </div>
          {fotos.length > 1 && (
            <div className="galeria-setas">
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() => passar(-1)}
              >
                <IconeSeta para="tras" />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => passar(1)}
              >
                <IconeSeta para="frente" />
              </button>
            </div>
          )}
        </div>
      </ViewTransition>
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

import Image from "next/image";
import Link from "next/link";
import { Sol } from "./sol";

// As medidas da foto. A linha do mar fica em HORIZONTE, e o sol nasce dela.
const LARGURA = 1600;
const ALTURA = 1064;
const HORIZONTE = 616;

export function Capa() {
  return (
    <section className="capa">
      <div className="capa-foto">
        <div className="capa-cena">
          <Image
            src="/capa.webp"
            alt=""
            width={LARGURA}
            height={ALTURA}
            loading="eager"
            fetchPriority="high"
          />
          <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} aria-hidden="true">
            {/* O svg de dentro corta o sol na linha do mar. */}
            <svg width={LARGURA} height={HORIZONTE}>
              <g transform={`translate(1330 ${HORIZONTE}) scale(1.5)`}>
                <g className="sol-nascendo">
                  <Sol />
                </g>
              </g>
            </svg>
          </svg>
        </div>
      </div>
      <div className="capa-texto">
        <h1>Roupa boa de usar todo dia</h1>
        <p>Vestidos, camisetas, tênis e bolsas que combinam entre si.</p>
        <Link href="/categoria/vestidos" className="botao">
          Ver vestidos
        </Link>
      </div>
    </section>
  );
}

const RAIOS = Array.from({ length: 16 }, (_, i) => i * 22.5);

/** O sol com os raios em volta, no centro do desenho em que ele estiver. */
export function Sol() {
  return (
    <>
      <g className="sol-raios">
        {RAIOS.map((giro, i) => (
          <path
            key={giro}
            d={i % 2 === 0 ? "M0-66V-94" : "M0-66V-80"}
            transform={`rotate(${giro})`}
            stroke="var(--brasa)"
            strokeWidth="7"
            strokeLinecap="round"
          />
        ))}
      </g>
      <circle r="50" fill="var(--brasa)" />
    </>
  );
}

/** Uma cena com o sol no horizonte. A altura vai de 0, posto, a 1, no alto. */
export function Horizonte({ altura }: { altura: number }) {
  return (
    <svg className="horizonte" viewBox="0 0 320 170" aria-hidden="true">
      <svg width="320" height="150">
        <g transform={`translate(160 ${200 - altura * 100})`}>
          <g className="sol-nascendo">
            <Sol />
          </g>
        </g>
      </svg>
      <path
        d="M20 150h280M70 160h180M120 169h80"
        stroke="var(--tinta)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** O nome da loja, com meio sol no horizonte. */
export function Marca() {
  return (
    <>
      <svg viewBox="0 0 48 28" aria-hidden="true">
        <g stroke="var(--brasa)" strokeWidth="3.2" strokeLinecap="round">
          <path d="M24 2.5v4M9.5 8.5l2.9 2.9M38.5 8.5l-2.9 2.9M3 22.5h4M45 22.5h-4" />
        </g>
        <path d="M12.5 23a11.5 11.5 0 0 1 23 0z" fill="var(--brasa)" />
        <path
          d="M3 27h42"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      Aurora
    </>
  );
}

import type { ReactNode } from "react";

/** Todos no mesmo traço, em uma área de 24 x 24. O texto ao lado dá o nome. */
function Icone({ children }: { children: ReactNode }) {
  return (
    <svg
      className="icone"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconeSacola = () => (
  <Icone>
    <path d="M5 8h14l1 12.5H4z" />
    <path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5" />
  </Icone>
);
export const IconeBusca = () => (
  <Icone>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5.5 5.5" />
  </Icone>
);
export const IconeEntrega = () => (
  <Icone>
    <path d="M2.5 6h11.5v10.5H2.5zM14 9.5h4l3.5 3.5v3.5H14z" />
    <circle cx="7" cy="17.5" r="2" />
    <circle cx="17.5" cy="17.5" r="2" />
  </Icone>
);
export const IconeCamiseta = () => (
  <Icone>
    <path d="M8.5 4 3 7l2 4.5 2.5-1V20h9v-9.5l2.5 1L21 7l-5.5-3a3.5 3.5 0 0 1-7 0z" />
  </Icone>
);
export const IconeSeta = ({ para }: { para: "tras" | "frente" }) => (
  <Icone>
    <path d={para === "tras" ? "m14.5 5-7 7 7 7" : "m9.5 5 7 7-7 7"} />
  </Icone>
);
export const IconeFechar = () => (
  <Icone>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icone>
);
export const IconeCerto = () => (
  <Icone>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icone>
);

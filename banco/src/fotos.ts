import type { Desenho } from "./dados/produtos.ts";

/** Cada desenho cabe em uma área de 400 x 500. */
const FORMAS: Record<Desenho, string> = {
  vestido:
    '<path d="M150 80 L175 80 Q200 125 225 80 L250 80 L285 145 L252 165 L248 225 L305 420 L95 420 L152 225 L148 165 L115 145 Z"/><path d="M152 225 L248 225" fill="none"/>',
  camiseta:
    '<path d="M145 120 L175 110 Q200 140 225 110 L255 120 L325 180 L292 222 L262 200 L262 390 L138 390 L138 200 L108 222 L75 180 Z"/>',
  tenis:
    '<path d="M70 220 L135 210 Q165 270 235 285 L305 300 Q340 310 338 345 L68 345 Z"/><path d="M62 345 L344 345 L338 372 L68 372 Z" fill="#fff"/><path d="M150 243 L182 222 M172 262 L204 240 M198 275 L228 254" fill="none"/>',
  bolsa:
    '<path d="M140 220 Q140 110 200 110 Q260 110 260 220" fill="none" stroke-width="12"/><path d="M95 215 L305 215 L325 400 L75 400 Z"/><path d="M85 300 L315 300" fill="none"/>',
};

/** Cada foto do produto mostra o mesmo desenho de um jeito diferente. */
const VISTAS = [
  { area: "0 0 400 500", fundo: "#f4f1ec", giro: "" },
  {
    area: "0 0 400 500",
    fundo: "#e6ebef",
    giro: "translate(400 0) scale(-1 1)",
  },
  { area: "100 190 160 200", fundo: "#f4f1ec", giro: "" },
  { area: "0 0 400 500", fundo: "#efe6e6", giro: "rotate(-10 200 250)" },
  { area: "-150 -190 700 875", fundo: "#e7ede4", giro: "" },
];

export function desenharFoto(
  desenho: Desenho,
  cor: string,
  ordem: number,
): string {
  const vista = VISTAS[ordem - 1];
  if (!vista) throw new Error(`Não existe vista para a foto ${ordem}.`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista.area}" width="800" height="1000"><rect x="-150" y="-190" width="700" height="875" fill="${vista.fundo}"/><g transform="${vista.giro}" fill="${cor}" stroke="#1f1f24" stroke-width="4" stroke-linejoin="round">${FORMAS[desenho]}</g></svg>\n`;
}

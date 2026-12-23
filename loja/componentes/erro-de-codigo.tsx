"use client";

import { useEffect } from "react";

/** Defeito de propósito: gera um erro que só aparece no console do navegador. */
export function ErroDeCodigo() {
  useEffect(() => {
    // Fora do React, para o erro não derrubar a página.
    const espera = setTimeout(() => {
      throw new TypeError("Não foi possível ler as recomendações do produto");
    });
    return () => clearTimeout(espera);
  }, []);
  return null;
}

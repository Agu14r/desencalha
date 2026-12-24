"use client";

import { useEffect } from "react";
import { esvaziarCarrinho } from "@/lib/acoes";

/** Defeito de propósito: recarregar a página apaga o carrinho. */
export function EsvaziarAoRecarregar() {
  useEffect(() => {
    const [navegacao] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    if (navegacao?.type === "reload") void esvaziarCarrinho();
  }, []);
  return null;
}

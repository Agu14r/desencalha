"use client";

import { useFormStatus } from "react-dom";

/** Fica bloqueado durante o envio, para um clique duplo não gerar dois pedidos. */
export function BotaoDeFinalizar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="botao" disabled={pending}>
      {pending ? "Finalizando..." : "Finalizar pedido"}
    </button>
  );
}

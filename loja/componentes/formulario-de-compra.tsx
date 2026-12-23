"use client";

import Link from "next/link";
import { startTransition, useActionState, type FormEvent } from "react";
import { adicionarAoCarrinho } from "@/lib/acoes";
import { EscolhaDeTamanho, type Tamanho } from "./escolha-de-tamanho";

interface Props {
  tamanhos: Tamanho[];
  /** Defeito de propósito: esconde o botão em telas pequenas. */
  escondido: boolean;
}

export function FormularioDeCompra({ tamanhos, escondido }: Props) {
  const [aviso, adicionar, enviando] = useActionState(
    adicionarAoCarrinho,
    null,
  );
  const unico = tamanhos.length === 1 ? tamanhos[0] : undefined;
  const esgotado = tamanhos.every((t) => !t.disponivel);

  // Se o React enviasse o formulário sozinho, ele o limparia em seguida, e o
  // tamanho pareceria escolhido sem estar.
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    startTransition(() => adicionar(dados));
  }

  return (
    <form action={adicionar} onSubmit={enviar}>
      {unico ? (
        <input type="hidden" name="variacao" value={unico.id} />
      ) : (
        <EscolhaDeTamanho tamanhos={tamanhos} />
      )}
      {esgotado ? (
        <p className="aviso">Este produto está esgotado.</p>
      ) : (
        <button
          type="submit"
          className={escondido ? "botao so-em-tela-grande" : "botao"}
          disabled={enviando}
        >
          {enviando ? "Adicionando..." : "Adicionar ao carrinho"}
        </button>
      )}
      <div aria-live="polite">
        {aviso && !enviando && (
          <p className="aviso">
            {aviso.texto}{" "}
            {aviso.tipo === "certo" && (
              <Link href="/carrinho">Ver carrinho</Link>
            )}
          </p>
        )}
      </div>
    </form>
  );
}

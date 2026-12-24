"use client";

import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
} from "react";
import { adicionarAoCarrinho } from "@/lib/acoes";
import { EscolhaDeTamanho, type Tamanho } from "./escolha-de-tamanho";
import { ItemAdicionado, type ProdutoAdicionado } from "./item-adicionado";

interface Props {
  produto: ProdutoAdicionado;
  tamanhos: Tamanho[];
  /** Defeito de propósito: esconde o botão em telas pequenas. */
  escondido: boolean;
  /** Defeito de propósito: algo invisível fica na frente do botão. */
  coberto: boolean;
  /** Defeito de propósito: escolher um tamanho gera um erro de código. */
  falhaAoClicar: boolean;
  /** Defeito de propósito: o botão nunca aceita o clique. */
  desativado: boolean;
}

export function FormularioDeCompra({
  produto,
  tamanhos,
  escondido,
  coberto,
  falhaAoClicar,
  desativado,
}: Props) {
  const [aviso, adicionar, enviando] = useActionState(
    adicionarAoCarrinho,
    null,
  );
  const [enviado, setEnviado] = useState<string>();
  const [fechado, setFechado] = useState(false);
  const unico = tamanhos.length === 1 ? tamanhos[0] : undefined;
  const esgotado = tamanhos.every((t) => !t.disponivel);

  // Se o React enviasse o formulário sozinho, ele o limparia em seguida, e o
  // tamanho pareceria escolhido sem estar.
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const escolhido = String(dados.get("variacao"));
    setEnviado(tamanhos.find((t) => String(t.id) === escolhido)?.nome);
    setFechado(false);
    startTransition(() => adicionar(dados));
  }

  return (
    <form action={adicionar} onSubmit={enviar}>
      {unico ? (
        <input type="hidden" name="variacao" value={unico.id} />
      ) : (
        <EscolhaDeTamanho tamanhos={tamanhos} falhaAoClicar={falhaAoClicar} />
      )}
      {esgotado ? (
        <p className="aviso">Este produto está esgotado.</p>
      ) : (
        <>
          <button
            type="submit"
            className={escondido ? "botao so-em-tela-grande" : "botao"}
            disabled={enviando || desativado}
          >
            {enviando ? "Adicionando..." : "Adicionar ao carrinho"}
          </button>
          {coberto && <div className="na-frente" />}
        </>
      )}
      <div aria-live="polite">
        {aviso?.tipo === "erro" && !enviando && (
          <p className="aviso tremer">{aviso.texto}</p>
        )}
        {aviso?.tipo === "certo" && !enviando && !fechado && (
          <ItemAdicionado
            produto={produto}
            tamanho={unico ? undefined : enviado}
            aoFechar={() => setFechado(true)}
          />
        )}
      </div>
    </form>
  );
}

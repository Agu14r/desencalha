"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { formatarPreco } from "@/lib/formatos";
import { escreverCep, lerCep, type Frete } from "@/lib/frete";

type Situacao =
  | { tipo: "inicio" | "calculando" }
  | { tipo: "erro"; texto: string }
  | { tipo: "pronto"; frete: Frete };

interface Props {
  totalCentavos: number;
  /** Defeito de propósito: o total esquece o frete. */
  semFrete: boolean;
}

export function CalculoDeFrete({ totalCentavos, semFrete }: Props) {
  const [situacao, setSituacao] = useState<Situacao>({ tipo: "inicio" });

  async function calcular(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cep = lerCep(String(new FormData(evento.currentTarget).get("cep")));
    if (!cep) {
      setSituacao({ tipo: "erro", texto: "Digite um CEP com 8 números." });
      return;
    }
    setSituacao({ tipo: "calculando" });
    try {
      const resposta = await fetch(`/api/frete?cep=${cep}`);
      if (!resposta.ok) throw new Error(`Frete respondeu ${resposta.status}`);
      setSituacao({ tipo: "pronto", frete: await resposta.json() });
    } catch {
      setSituacao({
        tipo: "erro",
        texto: "Não foi possível calcular o frete. Tente de novo.",
      });
    }
  }

  return (
    <section className="frete" aria-label="Frete">
      <p className="carrinho-total">
        Total dos produtos <strong>{formatarPreco(totalCentavos)}</strong>
      </p>
      <form onSubmit={calcular}>
        <label htmlFor="cep">CEP de entrega</label>
        <div className="frete-campo">
          <input
            id="cep"
            name="cep"
            inputMode="numeric"
            autoComplete="off"
            placeholder="00000-000"
            maxLength={9}
            onChange={({ target }) => {
              target.value = escreverCep(target.value);
            }}
          />
          <button type="submit" disabled={situacao.tipo === "calculando"}>
            {situacao.tipo === "calculando" ? "Calculando..." : "Calcular"}
          </button>
        </div>
      </form>
      <div aria-live="polite">
        {situacao.tipo === "erro" && <p className="aviso">{situacao.texto}</p>}
        {situacao.tipo === "pronto" && (
          <>
            <dl className="valores">
              <div>
                <dt>Frete, em até {situacao.frete.prazoDias} dias úteis</dt>
                <dd>{formatarPreco(situacao.frete.valorCentavos)}</dd>
              </div>
              <div className="valores-total">
                <dt>Total com frete</dt>
                <dd>
                  {formatarPreco(
                    totalCentavos +
                      (semFrete ? 0 : situacao.frete.valorCentavos),
                  )}
                </dd>
              </div>
            </dl>
            <Link href="/pagamento" className="botao">
              Ir para o pagamento
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

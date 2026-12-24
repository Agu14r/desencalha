import type { NextRequest } from "next/server";
import { obterCarrinho } from "@/lib/carrinho-atual";
import { demorarSeLento, estaLigado, temDefeito } from "@/lib/defeitos";
import { lerCep } from "@/lib/frete";

/** Calcula o frete do carrinho atual. O CEP não é guardado. */
export async function GET(pedido: NextRequest) {
  if (!lerCep(pedido.nextUrl.searchParams.get("cep"))) {
    return Response.json(
      { erro: "Digite um CEP com 8 números." },
      { status: 400 },
    );
  }
  const deSaoPaulo = /^[01]/.test(pedido.nextUrl.searchParams.get("cep")!);
  if (estaLigado("frete-so-em-sp") && !deSaoPaulo) {
    return Response.json({ erro: "Região não encontrada." }, { status: 422 });
  }
  const { linhas, frete } = await obterCarrinho();
  for (const { slug } of linhas) await demorarSeLento(slug, "frete-lento");
  if (linhas.length === 0) {
    return Response.json({ erro: "Seu carrinho está vazio." }, { status: 400 });
  }
  if (linhas.some(({ slug }) => temDefeito("frete-com-erro", slug))) {
    return Response.json({ erro: "Erro interno." }, { status: 500 });
  }
  if (linhas.some(({ slug }) => temDefeito("frete-sem-numero", slug))) {
    return Response.json({ prazoDias: frete.prazoDias });
  }
  return Response.json(frete);
}

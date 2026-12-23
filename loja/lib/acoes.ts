"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { abrirBanco } from "./banco";
import {
  definirQuantidade,
  escreverCarrinho,
  lerInteiro,
  limitePorItem,
  quantidadeDe,
  type Item,
} from "./carrinho";
import {
  COOKIE_DO_CARRINHO,
  lerItensDoCookie,
  obterCarrinho,
} from "./carrinho-atual";

export interface Aviso {
  tipo: "erro" | "certo";
  texto: string;
}

const UMA_SEMANA = 7 * 24 * 60 * 60;

async function guardar(itens: Item[]) {
  (await cookies()).set(COOKIE_DO_CARRINHO, escreverCarrinho(itens), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: UMA_SEMANA,
  });
}

async function buscarLimite(variacaoId: number) {
  const variacao = await abrirBanco().variacao.findUnique({
    where: { id: variacaoId },
    select: { estoque: true },
  });
  return limitePorItem(variacao?.estoque ?? 0);
}

export async function adicionarAoCarrinho(
  _anterior: Aviso | null,
  formulario: FormData,
): Promise<Aviso> {
  const variacaoId = lerInteiro(formulario.get("variacao"));
  if (!variacaoId) return { tipo: "erro", texto: "Escolha um tamanho." };

  const limite = await buscarLimite(variacaoId);
  if (limite === 0) return { tipo: "erro", texto: "Este item está esgotado." };

  const itens = await lerItensDoCookie();
  const quantidade = quantidadeDe(itens, variacaoId) + 1;
  if (quantidade > limite) {
    return {
      tipo: "erro",
      texto: "Você já tem no carrinho o máximo disponível deste item.",
    };
  }
  await guardar(definirQuantidade(itens, variacaoId, quantidade));
  return { tipo: "certo", texto: "Adicionado ao carrinho." };
}

export async function mudarQuantidade(formulario: FormData) {
  const variacaoId = lerInteiro(formulario.get("variacao"));
  const quantidade = lerInteiro(formulario.get("quantidade"));
  if (!variacaoId || !quantidade) return;

  const limite = await buscarLimite(variacaoId);
  await guardar(
    definirQuantidade(
      await lerItensDoCookie(),
      variacaoId,
      Math.min(quantidade, limite),
    ),
  );
}

export async function removerDoCarrinho(formulario: FormData) {
  const variacaoId = lerInteiro(formulario.get("variacao"));
  if (!variacaoId) return;
  await guardar(definirQuantidade(await lerItensDoCookie(), variacaoId, 0));
}

/**
 * O único lugar da loja que grava um pedido. O estoque não diminui, para os
 * dados inventados continuarem iguais ao gabarito.
 */
export async function finalizarPedido() {
  const { linhas, totalCentavos, frete } = await obterCarrinho();
  if (linhas.length === 0) redirect("/carrinho");

  await abrirBanco().pedido.create({
    data: { totalCentavos: totalCentavos + frete.valorCentavos },
  });
  (await cookies()).delete(COOKIE_DO_CARRINHO);
  redirect("/pedido-recebido");
}

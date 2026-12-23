// Separa os produtos nas prateleiras da vitrine. Cada um aparece uma vez só, na
// prateleira do que é mais urgente nele.
import type {
  AcaoDoPainel,
  ErroDoPainel,
  Painel,
  ProdutoDoPainel,
} from "./dados.ts";

export interface Item {
  /** O endereço dele na página, como "#vestido-azul". */
  id: string;
  nome: string;
  /** `null` no item que junta os erros da loja toda. */
  produto: ProdutoDoPainel | null;
  erros: ErroDoPainel[];
  acoes: AcaoDoPainel[];
}

export interface Prateleiras {
  consertar: Item[];
  parados: Item[];
  ajustar: Item[];
  vendendo: Item[];
  outros: Item[];
}

export const LOJA_TODA = "loja-toda";

export function arrumarPrateleiras(p: Painel): Prateleiras {
  const juntar = (
    id: string,
    nome: string,
    produto: ProdutoDoPainel | null,
  ): Item => {
    const erros = p.listaDeErros.filter(
      (e) => e.produto === (produto?.slug ?? null),
    );
    const origens = new Set([`#${id}`, ...erros.map((e) => `#erro-${e.id}`)]);
    return {
      id,
      nome,
      produto,
      erros,
      acoes: p.plano.filter((a) => origens.has(a.origem)),
    };
  };
  const prateleiras: Prateleiras = {
    consertar: [],
    parados: [],
    ajustar: [],
    vendendo: [],
    outros: [],
  };
  const lojaToda = juntar(LOJA_TODA, "Loja toda", null);
  const itens = [
    ...(lojaToda.erros.length > 0 ? [lojaToda] : []),
    ...p.produtos.map((x) => juntar(x.slug, x.nome, x)),
  ];
  for (const item of itens) {
    const { erros, produto } = item;
    const qual = erros.some((e) => e.gravidade === "grave")
      ? "consertar"
      : produto?.diagnostico
        ? "parados"
        : erros.length > 0
          ? "ajustar"
          : produto?.situacao === "vendendo"
            ? "vendendo"
            : "outros";
    prateleiras[qual].push(item);
  }

  const urgencia = ({ acoes }: Item) =>
    Math.min(...acoes.map((a) => a.prioridade));
  const naOrdemDoPlano = (a: Item, b: Item) => urgencia(a) - urgencia(b);
  prateleiras.consertar.sort(naOrdemDoPlano);
  prateleiras.ajustar.sort(naOrdemDoPlano);
  prateleiras.parados.sort(
    (a, b) =>
      b.produto!.valorEmEstoqueCentavos - a.produto!.valorEmEstoqueCentavos,
  );
  prateleiras.vendendo.sort((a, b) => b.produto!.vendas - a.produto!.vendas);
  return prateleiras;
}

// O que o robô conta sobre um elemento para quem vai consertar a página.
import { setTimeout as esperar } from "node:timers/promises";
import type { Locator } from "playwright";

/** Um aviso passageiro some neste tempo. Depois disso, ele atrapalha. */
const ESPERA_DO_QUE_COBRE = 3000;

/**
 * O que está na frente do meio do elemento e receberia o clique no lugar dele,
 * ou `null` se o caminho está livre.
 */
export async function acharOQueCobre(alvo: Locator): Promise<string | null> {
  const olhar = () =>
    alvo.evaluate((elemento) => {
      elemento.scrollIntoView({ block: "center", behavior: "instant" });
      const { left, top, width, height } = elemento.getBoundingClientRect();
      const naFrente = document.elementFromPoint(
        left + width / 2,
        top + height / 2,
      );
      if (!naFrente || elemento.contains(naFrente)) return null;
      const vazio = naFrente.cloneNode(false) as Element;
      return vazio.outerHTML.replace(/<\/[^>]+>$/, "").slice(0, 300);
    });
  const limite = Date.now() + ESPERA_DO_QUE_COBRE;
  let cobre = await olhar();
  while (cobre !== null && Date.now() < limite) {
    await esperar(200);
    cobre = await olhar();
  }
  return cobre;
}

/** Só a etiqueta de abertura, como `<button type="submit" class="botao">`. */
export const descreverElemento = (alvo: Locator): Promise<string> =>
  alvo.evaluate((elemento) => {
    const vazio = elemento.cloneNode(false) as Element;
    return vazio.outerHTML.replace(/<\/[^>]+>$/, "").slice(0, 300);
  });

/** Por que o elemento não aparece, com a regra de CSS que o esconde. */
export const explicarSumico = (alvo: Locator): Promise<string> =>
  alvo.evaluate((elemento) => {
    /** As regras que escondem o elemento, com as condições em volta. */
    const procurar = (regras: CSSRuleList, onde: Element): string[] =>
      [...regras].flatMap((regra) => {
        if (regra instanceof CSSMediaRule) {
          if (!matchMedia(regra.conditionText).matches) return [];
          return procurar(regra.cssRules, onde).map(
            (dentro) => `@media ${regra.conditionText} { ${dentro} }`,
          );
        }
        if (regra instanceof CSSStyleRule) {
          const { display, visibility } = regra.style;
          if (!onde.matches(regra.selectorText)) return [];
          if (display === "none")
            return [`${regra.selectorText} { display: none }`];
          if (visibility === "hidden")
            return [`${regra.selectorText} { visibility: hidden }`];
          return [];
        }
        return "cssRules" in regra
          ? procurar(regra.cssRules as CSSRuleList, onde)
          : [];
      });

    let atual: Element | null = elemento;
    while (atual) {
      const { display, visibility } = getComputedStyle(atual);
      if (display === "none" || visibility === "hidden") {
        const onde = atual;
        const regra = [...document.styleSheets]
          .flatMap((folha) => {
            try {
              return procurar(folha.cssRules, onde);
            } catch {
              // O navegador não deixa ler o CSS que vem de outro site.
              return [];
            }
          })
          .at(-1);
        const problema =
          display === "none" ? "display: none" : "visibility: hidden";
        return regra ?? `${problema} em <${onde.localName}>`;
      }
      atual = atual.parentElement;
    }
    const { width, height } = elemento.getBoundingClientRect();
    return `O elemento mede ${Math.round(width)} x ${Math.round(height)} pixels`;
  });

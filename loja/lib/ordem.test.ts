import { expect, test } from "vitest";
import { enderecoDaPagina, lerOrdem } from "./ordem";

test("lerOrdem aceita só as ordens que existem", () => {
  expect(lerOrdem("menor-preco")).toBe("menor-preco");
  expect(lerOrdem(undefined)).toBe("novidades");
  expect(lerOrdem("toString")).toBe("novidades");
  expect(lerOrdem(["menor-preco", "maior-preco"])).toBe("novidades");
});

test("enderecoDaPagina guarda a ordem ao mudar de página", () => {
  expect(enderecoDaPagina("/categoria/tenis", 1, "novidades")).toBe(
    "/categoria/tenis",
  );
  expect(enderecoDaPagina("/categoria/tenis", 2, "novidades")).toBe(
    "/categoria/tenis?pagina=2",
  );
  expect(enderecoDaPagina("/categoria/tenis", 2, "menor-preco")).toBe(
    "/categoria/tenis?pagina=2&ordem=menor-preco",
  );
});

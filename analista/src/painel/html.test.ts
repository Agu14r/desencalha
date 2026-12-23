import { expect, test } from "vitest";
import { html } from "./html.ts";

test("um texto com código aparece como texto", () => {
  expect(html`<p title="${'"x"'}">${"<script>"}</p>`.texto).toBe(
    '<p title="&quot;x&quot;">&lt;script&gt;</p>',
  );
});

test("aceita listas, pedaços prontos e ignora vazios", () => {
  const itens = ["a", "b"].map((t) => html`<b>${t}</b>`);
  expect(html`<p>${itens}${false}${null}${0}</p>`.texto).toBe(
    "<p><b>a</b><b>b</b>0</p>",
  );
});

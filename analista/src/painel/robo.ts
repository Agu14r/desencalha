import { Html } from "./html.ts";

/**
 * O robô é uma boia: fica na água, vigia a loja e avisa onde está raso. O mesmo
 * desenho está no pop-up, em navegador/robo.js.
 */
export const ROBO = new Html(`<svg viewBox="0 0 96 96" aria-hidden="true">
<circle cx="48" cy="11" r="7" fill="#ffd24a"/>
<path d="M45 17h6v11h-6z" fill="#0f2a3d"/>
<path d="M34 26h28l11 50H23z" fill="#e23d28"/>
<path d="M52 26h10l11 50H57z" fill="#b92a1b"/>
<path d="M31.500 38h33l4 18h-41z" fill="#fff"/>
<rect x="33" y="40" width="30" height="14" rx="7" fill="#0f2a3d"/>
<g class="olhos" fill="#fff"><circle cx="42" cy="47" r="3.500"/><circle cx="54" cy="47" r="3.500"/></g>
<path d="M12 74q36-10 72 0l-5 11q-31 8-62 0z" fill="#0f2a3d"/>
<path d="M2 84q8-7 15.300 0t15.300 0 15.300 0 15.300 0 15.300 0 15.300 0V96H2z" fill="#4fb0c6"/>
</svg>`);

/** O nome escrito. Os dois "g" são os olhos, e o pingo do "i" é a luz do robô. */
export const NOME =
  new Html(`<svg class="nome" viewBox="0 0 405 142" role="img" aria-label="Navigg" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round">
<path d="M14 98V16L62 98V16M142 43V98M167 43 187 98 207 43M231 48V98"/>
<circle cx="114" cy="71" r="28"/>
<circle class="luz" cx="231" cy="19" r="10.500" fill="#ffd24a" stroke="none"/>
<path d="M311 44V103a28 28 0 0 1-50 18M391 44V103a28 28 0 0 1-50 18"/>
<g fill="#fff"><circle cx="283" cy="71" r="28"/><circle cx="363" cy="71" r="28"/></g>
<g class="pupilas" fill="currentColor" stroke="none"><circle cx="287" cy="74" r="11"/><circle cx="367" cy="74" r="11"/></g>
</svg>`);

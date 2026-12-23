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

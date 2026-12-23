export const ESTILOS = `
:root { --texto: #1d2327; --suave: #5b656d; --linha: #dde2e6; --fundo: #fff; --faixa: #f4f6f7; --grave: #b42318; --medio: #8a5300; --leve: #475467; --marca: #0b5c55; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--fundo); color: var(--texto); font: 16px/1.55 system-ui, sans-serif; }
main { max-width: 960px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
h1 { margin: 0; font-size: 1rem; font-weight: 600; color: var(--marca); }
h2 { margin: 3.5rem 0 0.5rem; font-size: 1.6rem; line-height: 1.25; }
h3 { margin: 0; font-size: 1.15rem; line-height: 1.35; }
p { margin: 0.4rem 0; }
a { color: var(--marca); }
.resumo { margin: 0.75rem 0 0.5rem; font-size: clamp(1.5rem, 4vw, 2.2rem); font-weight: 600; line-height: 1.25; text-wrap: balance; }
.suave { color: var(--suave); }
.plano { margin: 1.25rem 0 0; padding: 0; list-style: none; border-top: 1px solid var(--linha); }
.plano li { display: grid; grid-template-columns: 2.5rem 1fr; padding: 1rem 0; border-bottom: 1px solid var(--linha); }
.plano .ordem { font-size: 1.15rem; font-weight: 600; color: var(--suave); font-variant-numeric: tabular-nums; }
.etiqueta { display: inline-block; padding: 0.1rem 0.55rem; border: 1px solid currentColor; border-radius: 3px; font-size: 0.82rem; font-weight: 600; }
.grave { color: var(--grave); } .medio { color: var(--medio); } .leve { color: var(--leve); }
.item { margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--linha); scroll-margin-top: 1rem; }
.erro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 20rem); gap: 1.5rem; }
video { display: block; width: 100%; max-height: 22rem; object-fit: contain; background: var(--faixa); border: 1px solid var(--linha); }
.tabela { margin-top: 1rem; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--linha); text-align: right; font-weight: 400; }
th:first-child { text-align: left; }
thead th { color: var(--suave); font-size: 0.9rem; }
tr.pista { background: #fdf3e3; } tr.pista th, tr.pista td { font-weight: 600; }
.conclusao { margin-top: 1rem; padding: 0.9rem 1.1rem; background: var(--faixa); }
@media (max-width: 640px) { .erro { grid-template-columns: minmax(0, 1fr); } th, td { padding: 0.5rem 0.4rem; } }
@media print { video { display: none; } .item { break-inside: avoid; } }
`;

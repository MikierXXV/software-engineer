import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const s = readFileSync('src/app/bloques.ts', 'utf8');
const i = s.indexOf('export const ICONOS_ANALOGIA'); const fin = s.indexOf('\n};', i);
const items = [...s.slice(i, fin).matchAll(/^\s{2}([a-z]+): '(.*)',$/gm)].map((m) => [m[1], m[2]]);
console.log(items.length);
const celda = ([n, d]) => `<div><svg viewBox="0 0 24 24" width="72" height="72" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</svg><br>${n}</div>`;
const html = (bg, fg) => `<body style="margin:0;background:${bg};color:${fg};font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(9,110px);gap:12px;padding:16px;text-align:center">${items.map(celda).join('')}</div>`;
const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 1100, height: 600 } });
for (const [t, bg, fg] of [['claro', '#fff', '#b3204d'], ['oscuro', '#111', '#7ddc7a']]) { await p.setContent(html(bg, fg)); await p.screenshot({ path: `notas/iconos-capturas/galeria-${t}.png` }); }
await nav.close();

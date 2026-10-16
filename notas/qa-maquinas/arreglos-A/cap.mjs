import { chromium } from 'playwright';
const IDS = ['busqueda-binaria','algoritmos-de-ordenacion','grafos-bfs-y-dfs','recursividad','arrays-y-listas-enlazadas'];
const CONF = [['es','claro',390],['es','claro',1440],['en','oscuro',390],['en','oscuro',1440]];
const sufijo = process.argv[2] ?? 'despues';
const b = await chromium.launch();
for (const id of IDS) for (const [lang,tema,w] of CONF) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(([l,t]) => { try { localStorage.setItem('idioma', l); localStorage.setItem('tema', t); } catch {} }, [lang, tema]);
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/#/c/' + id); await p.waitForTimeout(1500);
  await p.locator('#maquina').screenshot({ path: `${id}-${lang}-${tema}-${w}-${sufijo}.png` }).catch((e) => console.log('ERR', id, e.message.slice(0, 80)));
  const med = await p.evaluate(() => [...document.querySelectorAll('.vis-medidor')].map((m) => ({ t: m.textContent.trim().replace(/\s+/g, ' '), h: Math.round(m.getBoundingClientRect().height) })));
  console.log(id, lang, w, JSON.stringify(med.map((m) => m.h)));
  await ctx.close();
}
await b.close();

import { chromium } from 'playwright';
const b = await chromium.launch();
for (const W of [390]) {
  const p = await b.newPage({ viewport: { width: W, height: 900 } });
  for (const id of ['programacion-dinamica','circuit-breaker-y-fallos-en-cascada','escalado-horizontal-y-balanceo','observer','pilas-y-colas','cache','tabla-hash']) {
    await p.goto('http://localhost:4173/#/c/' + id); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => [...document.querySelectorAll('.vis-pista button')].map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    const w = r.map((x) => x[0]);
    console.log(W, id.padEnd(36), 'n=' + r.length, 'ancho min', Math.min(...w), 'alto', r[0]?.[1]);
  }
}
await b.close();

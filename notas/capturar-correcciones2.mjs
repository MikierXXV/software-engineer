import { chromium } from 'playwright';
const U = process.argv[2] ?? 'http://localhost:4175/';
const OUT = 'notas/capturas-correcciones/';
const ids = process.argv.slice(3);
const b = await chromium.launch();
for (const [w, h] of [[1440, 900], [390, 844]]) for (const tema of ['claro', 'oscuro']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
  await ctx.addInitScript((t) => localStorage.setItem('tema', t), tema);
  const p = await ctx.newPage();
  for (const id of ids) {
    await p.goto(`${U}#/c/${id}`); await p.waitForSelector('.vis-lienzo'); await p.waitForTimeout(900);
    await p.locator('#maquina').screenshot({ path: `${OUT}${id}-p1-${w}-${tema}.png` });
    for (let i = 0; i < 3; i++) { const bt = p.locator('#maquina button.btn', { hasText: /Paso\s*$/ }).first(); if (!(await bt.count())) break; await bt.click(); await p.waitForTimeout(800); }
    await p.locator('#maquina').screenshot({ path: `${OUT}${id}-p4-${w}-${tema}.png` });
  }
  await ctx.close();
}
await b.close();

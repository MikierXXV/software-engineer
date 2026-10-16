import { chromium } from 'playwright';
const U = process.argv[2] ?? 'http://localhost:4175/';
const OUT = 'notas/capturas-correcciones/';
const b = await chromium.launch();
for (const [w, h] of [[1440, 900], [390, 844]]) for (const tema of ['claro', 'oscuro']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
  await ctx.addInitScript((t) => localStorage.setItem('tema', t), tema);
  const p = await ctx.newPage();
  const tag = `${w}-${tema}`;
  const maq = () => p.locator('#maquina');
  const ir = async (c) => { await p.goto(`${U}#/c/${c}`); await p.waitForSelector('.vis-lienzo'); await p.waitForTimeout(700); };
  const paso = async (n) => { for (let i = 0; i < n; i++) { await p.locator('#maquina button.btn', { hasText: /Paso\s*$/ }).first().click(); await p.waitForTimeout(700); } };
  // SOLID: los cinco principios, todos los pasos
  await ir('principios-solid');
  await p.screenshot({ path: `${OUT}concepto-solid-${tag}.png` });
  const ops = p.locator('#maquina .vis-seg .vis-opcion');
  const nop = await ops.count();
  for (let k = 0; k < nop; k++) {
    await ops.nth(k).click({ force: true }); await p.waitForTimeout(500);
    for (let s = 1; s <= 4; s++) { await maq().screenshot({ path: `${OUT}solid-${'sOLID'[k]}-p${s}-${tag}.png` }); if (s < 4) await paso(1); }
  }
  // DOM
  for (const [v, n] of [[0, 'directo'], [1, 'virtual']]) {
    await ir('dom-y-dom-virtual'); await p.locator('#maquina .vis-seg .vis-opcion').nth(v).click({ force: true }); await p.waitForTimeout(500);
    await maq().screenshot({ path: `${OUT}dom-${n}-p1-${tag}.png` }); await paso(v ? 3 : 2); await maq().screenshot({ path: `${OUT}dom-${n}-p-${tag}.png` });
  }
  // RAG paso 2 y caché
  await ir('rag'); await paso(1); await maq().screenshot({ path: `${OUT}rag-p2-${tag}.png` }); await paso(1); await maq().screenshot({ path: `${OUT}rag-p3-${tag}.png` });
  await ir('cache'); await maq().screenshot({ path: `${OUT}cache-0-${tag}.png` }); await paso(12); await maq().screenshot({ path: `${OUT}cache-12-${tag}.png` });
  // Portada: filtros con familia
  await p.goto(U); await p.waitForSelector('.card'); await p.waitForTimeout(400);
  await p.click('#rail a.chip:nth-child(4)'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}portada-familia-${tag}.png` });
  await p.click('#btn-filtros'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}portada-panel-${tag}.png` });
  console.log(tag, 'deshabilitados:', await p.locator('#ops input:disabled').count());
  await ctx.close();
}
await b.close();

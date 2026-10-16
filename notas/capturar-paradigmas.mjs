import { chromium } from 'playwright';
const U = 'http://localhost:4173/';
const OUT = 'notas/paradigmas/';
const b = await chromium.launch();
const errs = [];
for (const [lang, tema] of [['es', 'claro'], ['en', 'oscuro']]) for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
  await ctx.addInitScript(([t, l]) => { localStorage.setItem('tema', t); localStorage.setItem('idioma', l); }, [tema, lang]);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${U}#/c/paradigmas-de-programacion`); await p.waitForSelector('.vis-lienzo'); await p.waitForTimeout(900);
  for (const op of [1, 2]) {
    
    const r = p.locator('#maquina .vis-opcion');
    const n = await r.count();
    if (op === 1) console.log(lang, w, 'controles:', n);
    await r.nth(op === 1 ? 1 : 2).click({ timeout: 3000 }).catch((e) => errs.push('click ' + e.message.slice(0, 80)));
    await p.waitForTimeout(500);
    for (let i = 0; i < 5; i++) { const bt = p.locator('#maquina button.btn', { hasText: lang === 'es' ? /Paso\s*$/ : /Step\s*$/ }).first(); if (!(await bt.count())) break; await bt.click(); await p.waitForTimeout(700); }
    await p.locator('#maquina').screenshot({ path: `${OUT}${lang}-${tema}-${w}-${op === 1 ? 'declarativo' : 'logico'}.png` });
    const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (over) errs.push(`desborde ${lang} ${w}`);
  }
  await ctx.close();
}
await b.close();
console.log(errs.length ? errs : 'sin errores');

// Capturas de los retoques de la portada: barra pegada, pie y botón de idioma.
import { chromium } from 'playwright';
const BASE = 'http://localhost:4173/';
const SALIDA = new URL('./', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const nav = await chromium.launch();
for (const tema of ['claro', 'oscuro']) for (const [nombre, w, h] of [['esc', 1440, 900], ['mov', 390, 844]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, colorScheme: tema === 'oscuro' ? 'dark' : 'light', deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => localStorage.setItem('tema', t), tema);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(BASE + '#/?f=fundamentos', { waitUntil: 'networkidle' });
  await p.evaluate(() => scrollTo(0, 700)); await p.waitForTimeout(500);
  await p.screenshot({ path: `${SALIDA}/${nombre}-${tema}-barra.png` });
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400);
  await p.screenshot({ path: `${SALIDA}/${nombre}-${tema}-pie.png` });
  const desb = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const box = await p.locator('[data-accion=idioma]').first().boundingBox();
  const bt = await p.locator('[data-accion=tema]').boundingBox();
  console.log(nombre, tema, 'desbordamiento', desb, 'idioma', box.width, box.height, 'tema', bt.width, bt.height, errs);
  await ctx.close();
}
// idioma: pulsa y comprueba que conserva la ruta
const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
await p.goto(BASE + '#/c/observer', { waitUntil: 'networkidle' }).catch(()=>{});
await p.locator('#cabecera [data-accion=idioma]').click(); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
console.log('tras idioma:', await p.evaluate(() => [document.documentElement.lang, location.hash, document.querySelector('.logo')?.textContent, document.querySelector('[data-accion=idioma]').getAttribute('aria-label')]));
await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
await p.screenshot({ path: `${SALIDA}/esc-en-pie.png` });
await nav.close();

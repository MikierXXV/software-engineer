// Herramienta de desarrollo de M4: abre una máquina, avanza N pasos del guion y fotografía.
// uso: node m4-prueba.mjs <id> <ancho> <es|en> <claro|oscuro> <pasos,a,sacar> <prefijo> [accion-libre]
import { chromium } from 'playwright';
const [id, anchoS = '1440', idioma = 'es', tema = 'claro', lista = '1', prefijo = '', libre = ''] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: Number(anchoS), height: 1100 }, colorScheme: tema === 'oscuro' ? 'dark' : 'light' });
await ctx.addInitScript(([i, t]) => { try { localStorage.setItem('idioma', i); localStorage.setItem('tema', t); } catch {} }, [idioma, tema]);
const p = await ctx.newPage();
const errs = [];
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', (e) => errs.push('EXC ' + e.message));
await p.goto(`http://localhost:5194/#/c/${id}`, { waitUntil: 'networkidle' });
await p.waitForTimeout(800);
const m = p.locator('#maquina');
await m.scrollIntoViewIfNeeded();
const sacar = new Set(lista.split(',').filter(Boolean).map(Number));
const max = Math.max(0, ...sacar);
for (let i = 0; i <= max; i++) {
  if (i > 0) { await p.locator('.vis-botones-sec .btn').nth(1).click(); await p.waitForTimeout(2600); }
  if (sacar.has(i) && prefijo) await m.screenshot({ path: `${prefijo}-paso${i + 1}.png` });
}
if (libre) {
  for (const a of libre.split(';')) {
    const [k, v] = a.split('=');
    if (k === 'paso') { for (let i = 0; i < Number(v); i++) { await p.locator('.vis-botones-sec .btn').nth(1).click(); await p.waitForTimeout(2600); } }
    else if (k === 'slider') await p.locator('#maquina input[type=range]').evaluate((el, val) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, v)
    else if (k === 'esperar') await p.waitForTimeout(Number(v));
    else if (k === 'click') await p.locator(v).first().click();
    else if (k === 'foto') await m.screenshot({ path: `${prefijo}-${v}.png` });
    else if (k === 'boton') await p.locator('#maquina .btn', { hasText: v }).first().click();
    else if (k === 'opcion') await p.locator('#maquina .vis-opcion', { hasText: v }).first().click();
    else if (k === 'tocar') await p.locator(`#maquina [aria-label^="${v}"]`).first().click();
  }
}
console.log('errores:', errs.join(' | ') || 'ninguno');
await b.close();

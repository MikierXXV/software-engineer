// Mide en las 86 máquinas, en cada paso y variante, que ningún nodo visible se salga del área útil del lienzo
// (margen mínimo) y recoge errores de consola. Uso: node notas/medir-encuadre.mjs [url]
import { chromium } from 'playwright';
import fs from 'node:fs';
const U = process.argv[2] ?? 'http://localhost:4175/';
const MIN = 6; // px mínimos entre cualquier forma o rótulo y el borde del lienzo
const ids = fs.readdirSync('content/es/maquinas').map((f) => f.replace('.json', ''));
const b = await chromium.launch();
const malos = [];
const errs = [];
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${w} ${p.url().split('/').pop()}: ${m.text()}`); });
  p.on('pageerror', (e) => errs.push(`${w} PAGEERROR ${e.message}`));
  for (const id of ids) {
    await p.goto(`${U}#/c/${id}`);
    await p.waitForSelector('.vis-lienzo', { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(350);
    const medir = async (etq) => {
      const r = await p.evaluate((MIN) => {
        const l = document.querySelector('#maquina .vis-lienzo');
        if (!l) return null;
        const L = l.getBoundingClientRect();
        const out = [];
        l.querySelectorAll('svg .nodo:not(.n-oculto) .forma, svg .nodo:not(.n-oculto) text, svg .d-mensajes text').forEach((e) => {
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const m = Math.min(r.left - L.left, L.right - r.right, r.top - L.top, L.bottom - r.bottom);
          if (m < MIN) out.push(`${e.tagName}${e.textContent ? ':' + e.textContent.slice(0, 18) : ''} margen ${m.toFixed(1)}`);
        });
        return out;
      }, MIN);
      if (r?.length) malos.push(`${id} ${w} ${etq}: ${[...new Set(r)].join(' | ')}`);
    };
    const total = async () => Number((await p.locator('.vis-contador').first().textContent().catch(() => ''))?.match(/de (\d+)/i)?.[1] ?? 0);
    const variantes = await p.locator('#maquina .vis-seg').first().locator('.vis-opcion').count().catch(() => 0);
    for (let v = 0; v < Math.max(1, variantes); v++) {
      if (variantes) await p.locator('#maquina .vis-seg').first().locator('.vis-opcion').nth(v).click({ force: true }).catch(() => {});
      await p.waitForTimeout(250);
      const n = Math.min(await total(), 60);
      for (let i = 0; i < Math.max(1, n); i++) {
        await p.waitForTimeout(120);
        await medir(`v${v} paso${i + 1}`);
        const sig = p.locator('#maquina button.btn', { hasText: /Paso\s*$/ }).first();
        if (!(await sig.count()) || (await sig.isDisabled())) break;
        await sig.click({ force: true });
      }
    }
  }
  await ctx.close();
}
await b.close();
console.log(malos.length ? `FUERA DE MARGEN (${malos.length}):\n` + malos.join('\n') : 'Ningún nodo fuera del área útil.');
console.log(errs.length ? `CONSOLA (${errs.length}):\n` + [...new Set(errs)].join('\n') : 'Sin errores de consola.');

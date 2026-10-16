// Captura los 6 de la muestra a 1440 en claro y oscuro: página entera y el bloque «Piénsalo así».
//   node notas/iconos-capturas/capturar.mjs [puerto]   (con `npx vite preview` en marcha)
import { chromium } from 'playwright';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url));
const PUERTO = process.argv[2] ?? '4180';
const IDS = ['cdn', 'event-loop', 'transacciones-acid', 'busqueda-binaria', 'tdd', 'rag'];
const nav = await chromium.launch();
for (const tema of ['claro', 'oscuro']) {
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript((t) => localStorage.setItem('tema', t), tema);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('EXC', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  for (const id of IDS) {
    await p.goto(`http://localhost:${PUERTO}/#/c/${id}`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(400);
    await p.evaluate(async () => {
      document.querySelectorAll('details').forEach((d) => (d.open = true));
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await p.waitForTimeout(300);
    const t = await p.evaluate(() => document.documentElement.dataset.tema);
    const ico = await p.evaluate(() => { const s = document.querySelector('.anal-ico svg'); return s ? s.innerHTML.length : -1; });
    console.log(tema, id, 'tema=' + t, 'svg=' + ico);
    await p.screenshot({ path: join(AQUI, `${id}-${tema}.png`), fullPage: true });
    await p.locator('#analogia').screenshot({ path: join(AQUI, `${id}-${tema}-analogia.png`) });
  }
  await ctx.close();
}
await nav.close();

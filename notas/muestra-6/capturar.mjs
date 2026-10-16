// Captura cada concepto de la muestra a 1440 y 390 y comprueba bloques vacíos y texto repetido.
//   node notas/muestra-6/capturar.mjs   (con `npx vite preview --port 4180` en marcha)
import { chromium } from 'playwright';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const IDS = ['cdn', 'event-loop', 'transacciones-acid', 'busqueda-binaria', 'tdd', 'rag'];
const navegador = await chromium.launch();
for (const [nombre, vp] of [['1440', { width: 1440, height: 900 }], ['390', { width: 390, height: 844 }]]) {
  const ctx = await navegador.newContext({ viewport: vp });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('EXC', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  for (const id of IDS) {
    await p.goto(`http://localhost:4180/#/c/${id}`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(500);
    await p.evaluate(async () => { // abre los plegables y recorre la página para que entren las animaciones
      document.querySelectorAll('details').forEach((d) => (d.open = true));
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await p.waitForTimeout(400);
    const diag = await p.evaluate(() => {
      const secciones = [...document.querySelectorAll('section')].map((s) => ({ id: s.id, h: s.getBoundingClientRect().height, txt: s.innerText.trim().length }));
      const vacias = secciones.filter((s) => s.txt < 20 || s.h < 20).map((s) => s.id);
      const parrafos = [...document.querySelectorAll('main p, main li')].map((e) => e.innerText.trim()).filter((t) => t.length > 40);
      const vistos = new Map(); const dup = [];
      for (const t of parrafos) { if (vistos.has(t)) dup.push(t.slice(0, 60)); vistos.set(t, 1); }
      return { secciones: secciones.map((s) => s.id).join(','), vacias, dup, anchoDoc: document.documentElement.scrollWidth };
    });
    console.log(nombre, id, JSON.stringify(diag));
    await p.screenshot({ path: join(AQUI, `${id}-${nombre}.png`), fullPage: true });
  }
  await ctx.close();
}
await navegador.close();

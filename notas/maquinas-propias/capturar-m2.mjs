// Capturas y pruebas de las máquinas propias M2. Uso: node notas/maquinas-propias/capturar-m2.mjs
// Necesita `npx vite preview --port 4175`. Deja PNG en notas/maquinas-propias/<id>/.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = 'http://localhost:4175';
export const consola = [];
export const navegador = await chromium.launch();
export async function ctx(vp, tema, lang, extra = {}) {
  const c = await navegador.newContext({ viewport: vp, ...extra });
  await c.addInitScript(([l, t]) => { try { localStorage.setItem('idioma', l); localStorage.setItem('tema', t); } catch {} }, [lang, tema]);
  const p = await c.newPage();
  p.on('console', (m) => { if (m.type() === 'error') consola.push(m.text()); });
  p.on('pageerror', (e) => consola.push(`EXC ${e.message}`));
  return [c, p];
}
export async function abrir(p, id) {
  await p.goto(`${BASE}/#/c/${id}`, { waitUntil: 'networkidle' });
  await p.locator('.vis-hueco').first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(1200);
}
export const btn = (p, rx) => p.locator('.vis-botones .btn').filter({ hasText: new RegExp(rx) }).first();
export const opcion = (p, rx) => p.locator('.vis-opcion').filter({ hasText: new RegExp(rx) }).first();
export const texto = (p) => p.locator('.vis-estado').innerText();
export async function foto(p, id, nombre) {
  await mkdir(`notas/maquinas-propias/${id}`, { recursive: true });
  await p.locator('.maq, .vis-hueco').first().screenshot({ path: `notas/maquinas-propias/${id}/${nombre}.png` });
}

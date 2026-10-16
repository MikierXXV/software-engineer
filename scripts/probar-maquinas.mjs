#!/usr/bin/env node
/**
 * Recorre CADA máquina entera —todos los pasos de todas las variantes— en escritorio y en móvil, y
 * avisa de lo que se rompe sin que ningún error lo delate: rótulos que se pisan, cajas montadas,
 * texto fuera del lienzo, objetivos táctiles diminutos.
 *
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/probar-maquinas.mjs                # todas
 *   node scripts/probar-maquinas.mjs observer rag   # solo estas
 *
 * capturar-sitio.mjs mide lo mismo, pero solo en el primer paso de cada máquina. Aquí se mide en
 * todos: un defecto que solo aparece en el paso cuatro de la variante «push» no se ve de otro modo.
 */
import { chromium } from 'playwright';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.URL_BASE ?? 'http://localhost:4173/';
const todas = readdirSync(join(RAIZ, 'content/es/maquinas')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : todas;
const VISTAS = [
  ['esc', { width: 1100, height: 900 }],
  ['mov', { width: 360, height: 800 }],
];
const fallos = [];

/** Se ejecuta en la página: lo que está mal en el estado actual del lienzo. */
function medir() {
  const problemas = [];
  const lienzo = document.querySelector('.vis-lienzo');
  if (!lienzo) return ['sin lienzo'];
  const marco = lienzo.getBoundingClientRect();
  const textos = [...lienzo.querySelectorAll('text')]
    .filter((t) => !t.closest('.n-oculto') && getComputedStyle(t).visibility !== 'hidden')
    .map((t) => ({ t, c: t.getBoundingClientRect() })).filter(({ c }) => c.width > 0);
  const nombre = (t) => `"${(t.textContent ?? '').slice(0, 28)}"`;
  const cortan = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  for (const { t, c } of textos) {
    if (c.left < marco.left - 1 || c.right > marco.right + 1 || c.top < marco.top - 1 || c.bottom > marco.bottom + 1) problemas.push(`recortado ${nombre(t)}`);
    if (c.height < 10) problemas.push(`pequeño ${nombre(t)} ${c.height.toFixed(1)}px`);
  }
  for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) {
    if (cortan(textos[i].c, textos[j].c)) problemas.push(`se pisan ${nombre(textos[i].t)} / ${nombre(textos[j].t)}`);
  }
  const cajas = [...lienzo.querySelectorAll('.nodo:not(.n-oculto) .forma:not(.d-grupo):not(.d-vacia)')]
    .map((f) => ({ f, c: f.getBoundingClientRect(), n: f.closest('.nodo')?.querySelector('text')?.textContent ?? '?' }));
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    if (cortan(cajas[i].c, cajas[j].c)) problemas.push(`cajas montadas "${cajas[i].n.slice(0, 18)}" / "${cajas[j].n.slice(0, 18)}"`);
  }
  for (const n of lienzo.querySelectorAll('[tabindex]')) {
    if (n.closest('.n-oculto')) continue;
    const c = n.getBoundingClientRect();
    if (c.width && Math.min(c.width, c.height) < 24) problemas.push(`táctil ${Math.min(c.width, c.height).toFixed(0)}px ${n.getAttribute('aria-label')}`);
  }
  return problemas;
}

const navegador = await chromium.launch();
for (const [vn, vp] of VISTAS) {
  const ctx = await navegador.newContext({ viewport: vp, colorScheme: 'dark', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  let actual = '';
  p.on('console', (m) => { if (m.type() === 'error') fallos.push(`[${vn}] ${actual}: consola: ${m.text().slice(0, 160)}`); });
  p.on('pageerror', (e) => fallos.push(`[${vn}] ${actual}: excepción: ${(e.stack ?? e.message).slice(0, 400)}`));
  for (const id of ids) {
    actual = id;
    await p.goto(`${BASE}#/c/${id}`, { waitUntil: 'networkidle' });
    await p.waitForSelector('.vis-hueco');
    await p.evaluate(() => document.querySelector('.vis-hueco')?.scrollIntoView({ block: 'center' }));
    try { await p.waitForSelector('.vis-hueco .vis-lienzo', { timeout: 6000 }); } catch { fallos.push(`[${vn}] ${id}: la máquina no arranca`); continue; }
    await p.waitForTimeout(250);
    const grupos = await p.$$('.vis-parametro');
    // Combinaciones: la opción por defecto de cada control, y cada opción de cada control por separado.
    const variantes = [[]];
    for (let g = 0; g < grupos.length; g++) {
      const n = await grupos[g].$$eval('.vis-opcion', (b) => b.length);
      for (let o = 0; o < n; o++) variantes.push([[g, o]]);
    }
    const vistos = new Set();
    for (const v of variantes) {
      // Se vuelve al estado base antes de cada variante, recargando.
      await p.goto(`${BASE}#/c/${id}`, { waitUntil: 'networkidle' });
      await p.reload({ waitUntil: 'networkidle' });
      await p.waitForSelector('.vis-hueco .vis-lienzo');
      for (const [g, o] of v) await (await p.$$('.vis-parametro'))[g].$$('.vis-opcion').then((b) => b[o].click());
      await p.waitForTimeout(150);
      const pasos = await p.$eval('.vis-estado .vis-contador', (c) => Number(c.textContent.match(/\d+/g)?.[1] ?? 0)).catch(() => 0);
      for (let i = 0; i < Math.max(1, pasos); i++) {
        if (i > 0) { await p.locator('.vis-botones-sec .btn').nth(1).click(); await p.waitForTimeout(Number(process.env.ESPERA_PASO ?? 80)); }
        const probs = await p.evaluate(medir);
        for (const pr of probs) {
          const clave = `${vn}|${id}|${pr}`;
          if (!vistos.has(clave)) { vistos.add(clave); fallos.push(`[${vn}] ${id} (variante ${JSON.stringify(v)}, paso ${i + 1}): ${pr}`); }
        }
      }
    }
  }
  await ctx.close();
}
await navegador.close();

if (fallos.length) {
  console.error(`\n${fallos.length} problema(s):\n`);
  for (const f of fallos) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`\n✓ ${ids.length} máquina(s) recorridas sin solapes ni recortes, en escritorio y móvil.\n`);

#!/usr/bin/env node
/**
 * Fotografía la máquina de uno o varios conceptos, en un paso concreto y en los dos anchos.
 *
 *   node scripts/foto-maquina.mjs observer [paso] [claro|oscuro]
 *
 * Herramienta de desarrollo: sirve para MIRAR lo que el validador no ve (si el dibujo se entiende).
 * Necesita el sitio compilado y servido en el puerto 4173.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const [id = 'observer', paso = '0', tema = 'oscuro'] = process.argv.slice(2);
const SALIDA = join(RAIZ, 'capturas');
await mkdir(SALIDA, { recursive: true });
const navegador = await chromium.launch();
for (const [nombre, vp] of [['esc', { width: 1100, height: 900 }], ['mov', { width: 360, height: 800 }]]) {
  const ctx = await navegador.newContext({ viewport: vp, colorScheme: tema === 'oscuro' ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  p.on('pageerror', (e) => console.log('EXC', e.message));
  await p.goto(`http://localhost:4173/#/c/${id}`, { waitUntil: 'networkidle' });
  const hueco = p.locator('.vis-hueco');
  await hueco.scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  for (let i = 0; i < Number(paso); i++) { await p.locator('.vis-botones-sec .btn').nth(1).click(); await p.waitForTimeout(900); }
  await p.waitForTimeout(500);
  await hueco.screenshot({ path: join(SALIDA, `m-${id}-${nombre}-${paso}.png`) });
  await ctx.close();
}
await navegador.close();
console.log('ok');

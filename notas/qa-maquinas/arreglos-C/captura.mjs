// uso: node captura.mjs <sufijo> [ids,coma]   → guarda <id>-<idioma>-<tema>-<ancho>-<sufijo>.png en esta carpeta
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const suf = process.argv[2] ?? 'despues';
const ids = (process.argv[3] ?? 'escalado-horizontal-y-balanceo,circuit-breaker-y-fallos-en-cascada,programacion-dinamica,embeddings').split(',');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [lang, tema] of [['es', 'claro'], ['en', 'oscuro']]) for (const W of [390, 1440]) {
  const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
  await ctx.addInitScript(([l, t]) => { localStorage.setItem('idioma', l); localStorage.setItem('tema', t); }, [lang, tema]);
  const p = await ctx.newPage();
  for (const id of ids) {
    await p.goto('http://localhost:4180/#/c/' + id);
    await p.waitForTimeout(2500);
    const m = p.locator('#maquina');
    await m.scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    await m.screenshot({ path: path.join(dir, `${id}-${lang}-${tema}-${W}-${suf}.png`) });
  }
  await ctx.close();
}
await b.close();

import { chromium } from 'playwright';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [lang, tema] of [['es', 'claro'], ['en', 'oscuro']]) for (const W of [390, 1440]) {
  const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
  await ctx.addInitScript(([l, t]) => { localStorage.setItem('idioma', l); localStorage.setItem('tema', t); }, [lang, tema]);
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/#/c/embeddings'); await p.waitForTimeout(2500);
  await p.locator('.vis-acciones button, .vis-botones button').first().click(); await p.waitForTimeout(800);
  for (const q of [0, 1, 2]) {
    const opts = p.locator('.vis-parametro').nth(1).locator('.vis-opcion');
    await opts.nth(q).click(); await p.waitForTimeout(600);
    await p.locator('.vis-lienzo').screenshot({ path: path.join(dir, `embeddings-2d-${lang}-${tema}-${W}-q${q}.png`) });
  }
  await ctx.close();
}
await b.close();

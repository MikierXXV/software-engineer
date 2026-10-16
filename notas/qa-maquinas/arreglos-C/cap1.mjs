import { chromium } from 'playwright';
const [,, id, paso='3', ancho='360', tema='dark', salida] = process.argv;
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: +ancho, height: 800 }, colorScheme: tema, reducedMotion: 'reduce' });
const p = await c.newPage();
await p.goto(`${process.env.URL_BASE ?? 'http://localhost:4180/'}#/c/${id}`, { waitUntil: 'networkidle' });
await p.waitForSelector('.vis-hueco .vis-lienzo');
for (let i = 1; i < +paso; i++) { await p.locator('.vis-botones-sec .btn').nth(1).click(); await p.waitForTimeout(100); }
await p.waitForTimeout(300);
const info = await p.evaluate(() => { const l = document.querySelector('.vis-lienzo'); const r = l.getBoundingClientRect(); return { w: r.width, h: r.height, ar: l.style.aspectRatio, vb: l.querySelector('svg')?.getAttribute('viewBox') }; });
console.log(JSON.stringify(info));
await p.locator('.vis-hueco').first().screenshot({ path: salida });
await b.close();

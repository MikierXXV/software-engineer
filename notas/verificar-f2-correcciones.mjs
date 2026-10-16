import { chromium } from 'playwright';
const U = process.env.URL ?? 'http://localhost:4181/';
const OUT = 'notas/capturas-f2b/';
const b = await chromium.launch();
const L = (...a) => console.log(...a);
const estado = (p) => p.evaluate(() => ({ c: document.querySelector('.vis-contador')?.textContent, n: document.querySelector('.vis-narracion')?.textContent }));

for (const [w, h] of [[1440, 900], [390, 844]]) for (const tema of ['claro', 'oscuro']) for (const idioma of ['es', 'en']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
  await ctx.addInitScript(([t, i]) => { localStorage.setItem('tema', t); localStorage.setItem('idioma', i); }, [tema, idioma]);
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  const tag = `${w}-${tema}-${idioma}`;
  for (const c of ['observer', 'pilas-y-colas', 'cache']) {
    await p.goto(`${U}#/c/${c}`); await p.waitForSelector('.vis-mando'); await p.waitForTimeout(900);
    await p.screenshot({ path: `${OUT}${c}-${tag}.png`, fullPage: true });
    const resumen = await p.locator('.cab .resumen').count();
    if (resumen) L(`${tag} ${c}: RESUMEN visible`);
    const chev = await p.locator('.vis-seg-mas, .vis-seg-menos').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    if (chev.some((x) => !x)) L(`${tag} ${c}: chevron sin nombre`);
    const desb = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (desb > 0) L(`${tag} ${c}: desborde ${desb}`);
  }
  if (tema === 'claro' && idioma === 'es') {
    // 1a. pilas: 4 clics seguidos
    await p.goto(`${U}#/c/pilas-y-colas`); await p.waitForSelector('.vis-mando'); await p.waitForTimeout(700);
    const meter = p.locator('#maquina button.btn', { hasText: /Meter/ }).first();
    await meter.click(); await meter.click(); await meter.click(); await meter.click();
    await p.waitForTimeout(4500);
    L(`${tag} pilas 4 clics → platos:`, await p.locator('#maquina [data-id]').count(), JSON.stringify(await estado(p)));
    // selector pilas completo visible
    const seg = await p.locator('.vis-seg').first().evaluate((s) => ({ sw: s.scrollWidth, cw: s.clientWidth }));
    L(`${tag} pilas selector scrollWidth/clientWidth`, JSON.stringify(seg));
    // 1b. observer: canal y Eva a 300ms
    await p.goto(`${U}#/c/observer`); await p.waitForSelector('.vis-mando'); await p.waitForTimeout(700);
    const tocs = p.locator('#maquina .m-tocable');
    L(`${tag} observer tocables`, JSON.stringify(await tocs.evaluateAll((e) => e.map((x) => x.getAttribute('aria-label')))));
    await tocs.first().click({ force: true }); await p.waitForTimeout(300);
    await tocs.nth(2).click({ force: true }); await p.waitForTimeout(300);
    L(`${tag} observer a los 600ms`, JSON.stringify(await estado(p)));
    await p.waitForTimeout(5000);
    L(`${tag} observer final`, JSON.stringify(await estado(p)));
    // 1c. cache: dos toques en K1 a 1.5 s
    await p.goto(`${U}#/c/cache`); await p.waitForSelector('.vis-mando'); await p.waitForTimeout(700);
    const k1 = p.locator('#maquina [data-id="k0"]');
    await k1.click({ force: true }); await p.waitForTimeout(1500); await k1.click({ force: true });
    await p.waitForTimeout(500);
    L(`${tag} cache tras 2 toques`, JSON.stringify(await estado(p)));
    await p.waitForTimeout(5000);
    L(`${tag} cache final`, JSON.stringify(await estado(p)), 'consultas/aciertos:', await p.locator('.vis-medidor b').allTextContents());
    // 4. vaciar tras parar tráfico
    await p.goto(`${U}#/c/cache`); await p.waitForSelector('.vis-mando'); await p.waitForTimeout(700);
    const trafico = p.locator('#maquina button.btn[aria-pressed]').first();
    await trafico.click(); await p.waitForTimeout(1500);
    L(`${tag} cache tráfico: ${JSON.stringify(await estado(p))}`);
    await p.screenshot({ path: `${OUT}cache-trafico-${tag}.png` });
    await trafico.click();
    await p.locator('#maquina button.btn', { hasText: /Vaciar/ }).click();
    await p.waitForTimeout(3500);
    const llenas = await p.locator('#maquina .m-hueco').count();
    L(`${tag} vaciar: casillas vacías ${llenas}/6`, JSON.stringify(await estado(p)));
  }
  if (errs.length) L(`${tag} ERRORES`, errs.slice(0, 5));
  await ctx.close();
}
await b.close();

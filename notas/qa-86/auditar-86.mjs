// QA-86: recorre los 86 conceptos x es/en x claro/oscuro x 390/1440 y escribe notas/qa-86/resultados.json
//   node notas/qa-86/auditar-86.mjs   (con `npx vite preview --port 4173` en marcha)
import { chromium } from 'playwright';
import { readdirSync, writeFileSync } from 'node:fs';
const U = 'http://localhost:4173/';
const IDS = readdirSync('content/es/conceptos').map((f) => f.replace('.json', ''));
const combos = [];
for (const i of ['es', 'en']) for (const t of ['claro', 'oscuro']) for (const w of [390, 1440]) combos.push({ i, t, w });
const ES = 'el la los las de que y en un una para con por se es del al no lo como más su sus este esta son pero cuando si'.split(' ');
const EN = 'the and of to is in that for with are it as on this be an or you your by from not when if'.split(' ');
const b = await chromium.launch();
const res = [];
async function corre({ i, t, w }) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 }, hasTouch: w < 500 });
  await ctx.addInitScript(([t, i]) => { localStorage.setItem('tema', t); localStorage.setItem('idioma', i); }, [t, i]);
  const p = await ctx.newPage();
  let errs = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message.slice(0, 200)));
  p.on('requestfailed', (r) => errs.push('REQFAIL ' + r.url().slice(-80)));
  for (const id of IDS) {
    errs = [];
    try {
      await p.goto(`${U}#/c/${id}`, { waitUntil: 'load' });
      await p.waitForSelector('section.bloque', { timeout: 8000 });
      await p.waitForTimeout(450);
      const d = await p.evaluate(async ({ ES, EN }) => {
        document.querySelectorAll('details').forEach((x) => (x.open = true));
        for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 200));
        const o = {};
        const vw = document.documentElement.clientWidth;
        o.desborde = document.documentElement.scrollWidth - vw;
        o.fuera = [...document.querySelectorAll('.col *')].filter((e) => {
          if (e.closest('svg') && !e.matches('svg')) return false;
          if (e.closest('.cod-tabs, pre, .vis-seg')) return false;
          const r = e.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1;
        }).slice(0, 4).map((e) => e.tagName + '.' + (e.className?.baseVal ?? e.className));
        o.vacios = [...document.querySelectorAll('section.bloque')].filter((s) => s.innerText.trim().length < 25 || s.getBoundingClientRect().height < 30).map((s) => s.id);
        o.secciones = [...document.querySelectorAll('section.bloque, section.maq')].map((s) => s.id).join(',');
        o.idea = document.querySelector('.idea')?.innerText.replace(/^[^\n]*\n+/, '').trim() ?? '';
        o.res = document.querySelector('.vis-resolucion')?.innerText.replace(/^[^:]{2,25}:\s*/, '').trim() ?? '';
        o.alt = document.querySelector('.vis-alternativa')?.innerText.trim() ?? '';
        o.sinMaquina = !document.querySelector('.vis-lienzo svg, .vis-lienzo canvas, .vis-lienzo [data-id]');
        const l = document.querySelector('.vis-lienzo'); const lr = l?.getBoundingClientRect();
        o.lienzo = lr ? [Math.round(lr.width), Math.round(lr.height)] : null;
        const clone = document.querySelector('.col').cloneNode(true);
        clone.querySelectorAll('pre, svg, script, style, .cod-bar').forEach((e) => e.remove());
        const txt = clone.innerText;
        o.claves = [...new Set(txt.match(/\b(?:vis|bloques|ui|VIS|BLOQUES|UI)\.[a-z_]{3,}[a-z_.]*/g) ?? [])].slice(0, 5);
        o.rotos = [...new Set(txt.match(/undefined|\[object Object\]|NaN|\{\{[^}]*\}\}/g) ?? [])];
        const svgtxt = [...document.querySelectorAll('.vis-lienzo text')].map((e) => e.textContent).join(' ');
        const pal = (txt + ' ' + svgtxt).toLowerCase().match(/\p{L}+/gu) ?? [];
        const nES = pal.filter((x) => ES.includes(x)).length, nEN = pal.filter((x) => EN.includes(x)).length;
        o.ratioES = +(nES / Math.max(1, nES + nEN)).toFixed(2); o.nPal = pal.length;
        const cont = [...document.querySelectorAll('.anal-ico, .error-ico, .ico-t, .cu h3, .det summary, .pasos li')];
        o.iconos = cont.map((c) => c.querySelector('svg')).filter(Boolean).filter((s) => {
          const r = s.getBoundingClientRect(); const hijos = s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse,use').length;
          let uso = false; s.querySelectorAll('use').forEach((u) => { const h = u.getAttribute('href') || u.getAttribute('xlink:href'); if (h && !document.querySelector(h)) uso = true; });
          return r.width < 4 || r.height < 4 || hijos === 0 || uso;
        }).map((s) => s.parentElement.className || s.parentElement.tagName);
        o.icoVacios = [...document.querySelectorAll('.anal-ico, .error-ico')].filter((e) => !e.querySelector('svg')).length;
        o.cod = [...document.querySelectorAll('.cod')].map((c) => {
          const r = c.getBoundingClientRect(); const pre = c.querySelector('pre'); const bar = c.querySelector('.cod-bar');
          return { derecha: Math.round(r.right), ancho: Math.round(r.width), preOver: pre.scrollWidth - pre.clientWidth, overflowX: getComputedStyle(pre).overflowX, barOver: bar ? bar.scrollWidth - bar.clientWidth : 0, paneles: c.querySelectorAll('pre').length };
        });
        o.comp = [...document.querySelectorAll('.comp')].map((c) => {
          const r = c.getBoundingClientRect(); const cel = [...c.querySelectorAll('td')].map((x) => x.getBoundingClientRect().width);
          const fs = Math.min(...[...c.querySelectorAll('td,th')].map((x) => parseFloat(getComputedStyle(x).fontSize)));
          return { ancho: Math.round(r.width), derecha: Math.round(r.right), scrollOver: c.scrollWidth - c.clientWidth, celMin: Math.round(Math.min(...cel)), fontMin: fs, display: getComputedStyle(c.querySelector('tr')).display, nCols: c.querySelectorAll('thead th').length };
        });
        o.sinNombre = [...document.querySelectorAll('button, a')].filter((e) => !e.innerText.trim() && !e.getAttribute('aria-label') && !e.getAttribute('title')).length;
        o.minuto = /\b\d{1,2}:\d{2}\b/.test(document.querySelector('.cab')?.innerText ?? '');
        return o;
      }, { ES, EN });
      d.errs = [...errs];
      res.push({ id, i, t, w, ...d });
    } catch (e) { res.push({ id, i, t, w, fallo: String(e.message).slice(0, 200), errs: [...errs] }); }
  }
  await ctx.close();
}
const cola = [...combos];
await Promise.all([0, 1, 2, 3].map(async () => { while (cola.length) await corre(cola.shift()); }));
await b.close();
writeFileSync('notas/qa-86/resultados.json', JSON.stringify(res));
console.log('hecho', res.length);

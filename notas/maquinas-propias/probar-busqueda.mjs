import { navegador, ctx, abrir, btn, opcion, texto, consola } from './capturar-m2.mjs';
const id = 'busqueda-binaria';
const [c, p] = await ctx({ width: 390, height: 900 }, 'claro', 'es');
await abrir(p, id);
const t = async () => (await texto(p)).replace(/\n/g, ' | ').slice(0, 260);
const med = async () => (await p.locator('.vis-medidores').innerText()).replace(/\n/g, ' | ');
console.log('ini', await t());
for (let i = 0; i < 5; i++) { await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(1000); console.log('r' + (i + 1), await t(), '||', await med()); }
// desordenada
await opcion(p, 'Desordenada').click(); await p.waitForTimeout(400);
for (let i = 0; i < 6; i++) { await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(1000); }
console.log('desord', await t(), '||', await med());
// reto
await opcion(p, 'Ordenada').click();
await btn(p, 'Reto').click();
await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(500);
console.log('reto', await t());
const botones = p.locator('.vis-lienzo [tabindex]');
console.log('botones', await botones.count());
for (const b of await botones.all()) { const bb = await b.boundingBox(); if (Math.min(bb.width, bb.height) < 24) console.log('TACTIL', bb); }
await botones.nth(0).click(); await p.waitForTimeout(1200);
console.log('reto resp', await t());
await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(400);
await p.locator('.vis-lienzo [tabindex]').nth(2).click(); await p.waitForTimeout(1200);
console.log('reto resp2', await t());
// deslizador
const sl = p.locator('.vis-parametro input[type=range]');
await sl.fill('33'); await p.waitForTimeout(600);
console.log('slider33', await t());
console.log('consola', consola);
await c.close();
const [c2, p2] = await ctx({ width: 1440, height: 1000 }, 'claro', 'es', { reducedMotion: 'reduce' });
await abrir(p2, id);
console.log('rm', (await texto(p2)).replace(/\n/g, ' | ').slice(0, 300), '||', (await p2.locator('.vis-medidores').innerText()).replace(/\n/g, ' | '));
await c2.close(); await navegador.close();

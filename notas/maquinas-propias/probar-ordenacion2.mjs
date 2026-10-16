import { navegador, ctx, abrir, btn, opcion, texto, consola } from './capturar-m2.mjs';
const id = 'algoritmos-de-ordenacion';
const [c, p] = await ctx({ width: 390, height: 900 }, 'claro', 'es');
await abrir(p, id);
const t = async () => (await texto(p)).replace(/\n/g, ' | ').slice(0, 170);
const barras = () => p.locator('.vis-lienzo [tabindex]');
// tú eliges
await opcion(p, 'tú eliges').click();
await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(500);
console.log('tu1', await t(), 'activos', await barras().count());
for (const b of await barras().all()) { const bb = await b.boundingBox(); if (Math.min(bb.width, bb.height) < 24) console.log('TACTIL', bb); }
await barras().nth(4).click(); await p.waitForTimeout(4500);
console.log('tu2', await t());
let guardas = 0;
while (!(await t()).includes('Ya está') && !(await t()).includes('Ordenada.') && guardas++ < 40) {
  await p.waitForTimeout(600);
  if (await barras().count()) { await barras().first().click(); await p.waitForTimeout(500); }
  else await btn(p, 'Siguiente paso').click();
  await p.waitForTimeout(2200);
}
console.log('tu fin', await t(), guardas);
// reto quicksort
await opcion(p, 'Quicksort .pivote').click();
await btn(p, 'Reto').click();
await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(500);
console.log('reto1', await t());
await barras().last().click(); await p.waitForTimeout(3500);
console.log('reto1 resp', await t());
// merge reto
await opcion(p, 'Merge sort').click(); await btn(p, 'Reto').isVisible();
await btn(p, 'Reto').click(); await p.waitForTimeout(200);
await btn(p, 'Reto').click(); // reto on (alterno)
await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(500);
console.log('mreto', await t(), await barras().count());
await barras().first().click(); await p.waitForTimeout(4000);
console.log('mreto resp', await t());
console.log('consola', consola);
await c.close();
// reduced motion
const [c2, p2] = await ctx({ width: 1440, height: 1000 }, 'claro', 'es', { reducedMotion: 'reduce' });
await abrir(p2, id);
console.log('rm', (await texto(p2)).replace(/\n/g, ' | ').slice(0, 250));
console.log((await p2.locator('.vis-medidores').innerText()).replace(/\n/g, ' | '));
await c2.close(); await navegador.close();

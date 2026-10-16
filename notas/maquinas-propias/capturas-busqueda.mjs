import { navegador, ctx, abrir, btn, opcion, foto, consola } from './capturar-m2.mjs';
const id = 'busqueda-binaria';
const casos = [
  ['es-claro-1440', { width: 1440, height: 1000 }, 'claro', 'es', { sig: 'Siguiente paso', rt: 'Reto', des: 'Desordenada', ord: '^Ordenada' }],
  ['es-claro-390', { width: 390, height: 900 }, 'claro', 'es', { sig: 'Siguiente paso', rt: 'Reto', des: 'Desordenada', ord: '^Ordenada' }],
  ['en-oscuro-1440', { width: 1440, height: 1000 }, 'oscuro', 'en', { sig: 'Next step', rt: 'Challenge', des: 'Unsorted', ord: '^Sorted' }],
  ['en-oscuro-390', { width: 390, height: 900 }, 'oscuro', 'en', { sig: 'Next step', rt: 'Challenge', des: 'Unsorted', ord: '^Sorted' }],
];
for (const [n, vp, tema, lang, t] of casos) {
  const [c, p] = await ctx(vp, tema, lang);
  await abrir(p, id);
  await foto(p, id, `${n}-0-inicio`);
  for (let i = 0; i < 2; i++) { await btn(p, t.sig).click(); await p.waitForTimeout(1100); }
  await foto(p, id, `${n}-1-guion-ronda2`);
  await btn(p, t.sig).click(); await p.waitForTimeout(1100);
  await btn(p, t.sig).click(); await p.waitForTimeout(1100);
  await foto(p, id, `${n}-2-hallado-lineal-sigue`);
  // reto
  await opcion(p, t.des).click(); await p.waitForTimeout(300);
  await opcion(p, t.ord).click(); await p.waitForTimeout(300);
  await btn(p, t.rt).click();
  await btn(p, t.sig).click(); await p.waitForTimeout(600);
  await foto(p, id, `${n}-3-reto-pregunta`);
  await btn(p, t.rt).click(); await p.waitForTimeout(300);
  // desordenada: la binaria falla (objetivo 63 en la fila desordenada: la binaria descarta mal)
  await opcion(p, t.des).click(); await p.waitForTimeout(300);
  for (let i = 0; i < 7; i++) { await btn(p, t.sig).click(); await p.waitForTimeout(950); }
  await foto(p, id, `${n}-4-desordenada-falla`);
  await c.close();
}
console.log('consola', consola);
await navegador.close();

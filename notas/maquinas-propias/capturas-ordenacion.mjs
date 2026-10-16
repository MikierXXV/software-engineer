import { navegador, ctx, abrir, btn, opcion, texto, foto, consola } from './capturar-m2.mjs';
const id = 'algoritmos-de-ordenacion';
const [lote] = process.argv.slice(2);
const casos = [
  ['es-claro-1440', { width: 1440, height: 1000 }, 'claro', 'es', { qu: 'Ya ordenada', qa: 'Quicksort .pivote', mg: 'Merge sort', tu: 'tú eliges', rt: 'Reto', sig: 'Siguiente paso', cmp: 'Comparar' }],
  ['es-claro-390', { width: 390, height: 900 }, 'claro', 'es', { qu: 'Ya ordenada', qa: 'Quicksort .pivote', mg: 'Merge sort', tu: 'tú eliges', rt: 'Reto', sig: 'Siguiente paso', cmp: 'Comparar' }],
  ['en-oscuro-1440', { width: 1440, height: 1000 }, 'oscuro', 'en', { qu: 'Already sorted', qa: 'Quicksort .pivot: last', mg: 'Merge sort', tu: 'you pick', rt: 'Challenge', sig: 'Next step', cmp: 'Compare' }],
  ['en-oscuro-390', { width: 390, height: 900 }, 'oscuro', 'en', { qu: 'Already sorted', qa: 'Quicksort .pivot: last', mg: 'Merge sort', tu: 'you pick', rt: 'Challenge', sig: 'Next step', cmp: 'Compare' }],
];
for (const [n, vp, tema, lang, t] of casos) {
  const [c, p] = await ctx(vp, tema, lang);
  await abrir(p, id);
  await foto(p, id, `${n}-0-inicio`);
  // Estado intermedio del guion: quicksort aleatoria, paso 3 del guion (a mitad de una partición)
  await btn(p, t.sig).click(); await p.waitForTimeout(1300);
  await foto(p, id, `${n}-1-particion-en-curso`);
  await p.waitForTimeout(3500);
  // merge sort en curso
  await opcion(p, t.mg).click(); await p.waitForTimeout(300);
  await btn(p, t.sig).click(); await p.waitForTimeout(2600);
  await btn(p, t.sig).click(); await p.waitForTimeout(900);
  await foto(p, id, `${n}-2-merge-memoria-auxiliar`);
  // reto en quicksort
  await opcion(p, t.qa).click(); await p.waitForTimeout(300);
  await btn(p, t.rt).click(); await p.waitForTimeout(200);
  await btn(p, t.sig).click(); await p.waitForTimeout(700);
  await foto(p, id, `${n}-3-reto-pregunta`);
  // tú eliges el pivote
  await btn(p, t.rt).click();
  await opcion(p, t.tu).click(); await p.waitForTimeout(300);
  await btn(p, t.sig).click(); await p.waitForTimeout(700);
  await foto(p, id, `${n}-4-tu-eliges`);
  // final con comparar
  await opcion(p, t.qa).click(); await opcion(p, t.qu).click(); await p.waitForTimeout(300);
  await btn(p, t.cmp).click(); await p.waitForTimeout(300);
  for (let i = 0; i < 10; i++) { await btn(p, t.sig).click(); await p.waitForTimeout(i < 2 ? 2300 : 1700); }
  await foto(p, id, `${n}-5-final-peor-caso`);
  await c.close();
}
console.log('consola', consola);
await navegador.close();

import { navegador, ctx, abrir, btn, opcion, texto, foto, consola } from './capturar-m2.mjs';
const id = 'algoritmos-de-ordenacion';
const [c, p] = await ctx({ width: 1440, height: 1000 }, 'claro', 'es');
await abrir(p, id);
// Quicksort último + ya ordenada, hasta el final
await opcion(p, 'Ya ordenada').click();
await btn(p, 'Siguiente paso').click();
await p.waitForTimeout(3000);
console.log('paso1:', (await texto(p)).replace(/\n/g, ' | '));
await foto(p, id, 'prueba-paso1');
for (let i = 0; i < 12; i++) { await btn(p, 'Siguiente paso').click(); await p.waitForTimeout(2200); }
console.log('final:', (await texto(p)).replace(/\n/g, ' | '));
console.log('medidores:', (await p.locator('.vis-medidores').innerText()).replace(/\n/g, ' | '));
await btn(p, 'Comparar los tres').click();
await p.waitForTimeout(500);
console.log('comparar:', (await texto(p)).replace(/\n/g, ' | '));
console.log('medidores:', (await p.locator('.vis-medidores').innerText()).replace(/\n/g, ' | '));
console.log('consola', consola);
await c.close(); await navegador.close();

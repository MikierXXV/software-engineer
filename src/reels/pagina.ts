/** La vista `#/reels`: todos los publicados, agrupados por familia en el orden de la Tabla. */

import { FAMILIAS, REELS, conceptoPorId } from '../app/contenido';
import { acentoDe } from '../app/acento';
import { escapar } from '../app/html';
import { enlace } from '../app/rutas';
import { reelEnLinea } from './reel';

export function paginaReels(): string {
  return FAMILIAS.map((f) => {
    const suyos = REELS.filter((r) => conceptoPorId(r.concepto)?.familia_id === f.id);
    if (!suyos.length) return '';
    return `
      <section class="fam" data-familia="${escapar(f.id)}" style="--acento: ${acentoDe(f.id)}" aria-labelledby="h-${escapar(f.id)}">
        <header class="fam-cab"><span class="punto" aria-hidden="true"></span><h2 id="h-${escapar(f.id)}">${escapar(f.nombre)}</h2></header>
        <ul class="reels-rejilla">${suyos.map((r) => `
          <li>${reelEnLinea(r, { href: enlace({ vista: 'concepto', id: r.concepto }), titulo: conceptoPorId(r.concepto)!.titulo })}</li>`).join('')}
        </ul>
      </section>`;
  }).join('');
}

/**
 * La paleta de búsqueda (⌘K, Ctrl+K o `/`): llegar a un concepto en dos pulsaciones.
 *
 * Es un `<dialog>` modal nativo, que ya trae lo difícil: atrapa el foco, cierra con Esc y esconde el
 * resto de la página a los lectores de pantalla. Encima se le pone el patrón de lista de opciones:
 * ↑↓ mueven, Intro abre el concepto y Mayús+Intro abre el vídeo en su minuto.
 *
 * Busca en título, símbolo, sinónimos y resumen, sin tildes ni mayúsculas, y SIEMPRE contesta algo:
 * sin coincidencias ofrece las tres más parecidas y el enlace a la Tabla, nunca una pantalla vacía.
 * Se carga con import() la primera vez que se abre, así que no pesa en el paquete inicial.
 */

import { CONCEPTOS, familiaPorId, normalizar, puntuar, type ConceptoIndice } from './contenido';
import { enlace } from './rutas';
import { acentoDe } from './acento';
import { t } from './textos';

const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Trigramas de un texto: sirven para encontrar «parecidos» cuando nada coincide exacto. */
function trigramas(s: string): Set<string> {
  const n = ` ${normalizar(s)} `;
  const out = new Set<string>();
  for (let i = 0; i + 3 <= n.length; i++) out.add(n.slice(i, i + 3));
  return out;
}

function parecido(c: ConceptoIndice, q: string): number {
  const a = trigramas(q);
  if (!a.size) return 0;
  const b = trigramas(`${c.titulo} ${c.simbolo} ${(c.sinonimos ?? []).join(' ')}`);
  let comunes = 0;
  for (const g of a) if (b.has(g)) comunes++;
  return comunes / a.size;
}

/** Puntuación por palabras: «patron observador» encuentra Observer aunque no sea una subcadena. */
function puntuarPalabras(c: ConceptoIndice, q: string): number {
  const palabras = normalizar(q).split(/\s+/).filter(Boolean);
  if (!palabras.length) return 1;
  const total = palabras.map((p) => puntuar(c, p));
  return total.every((x) => x > 0) ? total.reduce((a, b) => a + b, 0) : 0;
}

let dialogo: HTMLDialogElement | null = null;

export function abrirPaleta(): void {
  if (dialogo?.open) return;
  const previo = document.activeElement as HTMLElement | null;

  const d = document.createElement('dialog');
  d.className = 'paleta';
  d.setAttribute('aria-label', t('paleta.titulo'));
  d.innerHTML = `
    <div class="paleta-caja">
      <div class="paleta-campo">
        <input type="search" role="combobox" aria-expanded="true" aria-controls="paleta-lista" aria-autocomplete="list"
          placeholder="${escapar(t('paleta.marcador'))}" aria-label="${escapar(t('paleta.titulo'))}" autocomplete="off" spellcheck="false" />
        <button type="button" class="paleta-cerrar" aria-label="${escapar(t('paleta.cerrar'))}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </div>
      <p class="paleta-estado" role="status"></p>
      <ul id="paleta-lista" role="listbox" aria-label="${escapar(t('paleta.resultados'))}"></ul>
      <p class="paleta-ayuda">${escapar(t('paleta.ayuda'))}</p>
    </div>`;
  document.body.append(d);
  dialogo = d;

  const campo = d.querySelector<HTMLInputElement>('input')!;
  const lista = d.querySelector<HTMLUListElement>('ul')!;
  const estado = d.querySelector<HTMLElement>('.paleta-estado')!;
  let visibles: ConceptoIndice[] = [];
  let activo = 0;

  function fila(c: ConceptoIndice, i: number): string {
    const fam = familiaPorId(c.familia_id);
    return `<li role="option" id="paleta-o-${i}" data-i="${i}" aria-selected="${i === activo}" style="--acento: ${acentoDe(c.familia_id)}">
      <span class="paleta-sim" aria-hidden="true">${escapar(c.simbolo)}</span>
      <span class="paleta-nombre">${escapar(c.titulo)}</span>
      <span class="paleta-fam">${escapar(fam?.nombre ?? '')}</span>
    </li>`;
  }

  function pintar(): void {
    const q = campo.value.trim();
    let lis: ConceptoIndice[];
    estado.textContent = '';
    if (!q) {
      lis = CONCEPTOS.slice(0, 8);
    } else {
      lis = CONCEPTOS.map((c) => ({ c, p: puntuarPalabras(c, q) })).filter((x) => x.p > 0)
        .sort((a, b) => b.p - a.p).slice(0, 8).map((x) => x.c);
      if (!lis.length) {
        lis = CONCEPTOS.map((c) => ({ c, p: parecido(c, q) })).filter((x) => x.p > 0.2)
          .sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.c);
        estado.textContent = t('paleta.vacio');
      }
    }
    visibles = lis;
    activo = Math.min(activo, Math.max(0, lis.length - 1));
    lista.innerHTML = lis.map(fila).join('') +
      `<li class="paleta-tabla" role="presentation"><a href="${enlace({ vista: 'portada', busqueda: q })}">${escapar(t('paleta.ver_tabla'))}</a></li>`;
    campo.setAttribute('aria-activedescendant', lis.length ? `paleta-o-${activo}` : '');
  }

  function marcar(i: number): void {
    activo = (i + visibles.length) % Math.max(1, visibles.length);
    lista.querySelectorAll('[role="option"]').forEach((li, k) => li.setAttribute('aria-selected', String(k === activo)));
    campo.setAttribute('aria-activedescendant', `paleta-o-${activo}`);
    lista.querySelector(`#paleta-o-${activo}`)?.scrollIntoView({ block: 'nearest' });
  }

  function elegir(c: ConceptoIndice | undefined, video: boolean): void {
    if (!c) return;
    if (video) { window.open(c.video.url, '_blank', 'noopener'); return; }
    d.close();
    location.hash = enlace({ vista: 'concepto', id: c.id });
  }

  campo.addEventListener('input', () => { activo = 0; pintar(); });
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); marcar(activo + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(activo - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); elegir(visibles[activo], e.shiftKey); }
    // En un campo de búsqueda el primer Esc borra el texto; aquí cierra, como dice la ayuda.
    else if (e.key === 'Escape') { e.preventDefault(); d.close(); }
  });
  lista.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
    if (li) elegir(visibles[Number(li.dataset.i)], false);
    else if ((e.target as HTMLElement).closest('a')) d.close();
  });
  d.querySelector('.paleta-cerrar')!.addEventListener('click', () => d.close());
  // Clic fuera de la caja: cierra.
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => {
    d.remove();
    dialogo = null;
    // El foco vuelve a donde estaba: sin esto, quien navega con teclado vuelve a empezar la página.
    if (previo && document.contains(previo)) previo.focus();
  });

  pintar();
  d.showModal();
  campo.focus();
}


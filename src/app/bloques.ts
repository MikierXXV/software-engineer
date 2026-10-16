/**
 * El texto de un concepto en bloques (fase 2): En una frase → Piénsalo así → Cómo funciona →
 * Ejemplo → Error típico → Cuándo sí y cuándo no → Para ir más lejos → Para recordar.
 *
 * Todo el texto fijo sale de ui.json (`bloques.*`); lo que se lee sale de la ficha. Los límites de cada
 * campo los vigila scripts/validar-contenido.mjs con content/reglas.json → bloques, no este módulo.
 *
 * Markdown mínimo —**negrita**, *cursiva*, `código`— con un solo intérprete, `md()`. Se escapa ANTES de
 * marcar, así que ningún texto de la ficha puede colar HTML.
 */
import { t } from './textos';
import type { Concepto } from './contenido';

const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Markdown en línea. El código va primero y se aparta: dentro de `…` un asterisco es un asterisco. */
export function md(texto: string): string {
  return texto
    .split(/(`[^`]+`)/)
    .map((trozo) => trozo.length > 2 && trozo.startsWith('`') && trozo.endsWith('`')
      ? `<code>${escapar(trozo.slice(1, -1))}</code>`
      : escapar(trozo).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>'))
    .join('');
}

/** Trazos (24×24) de la analogía. validar-contenido.mjs lee las claves de aquí: una por línea, con dos espacios y solo letras a–z.
 *  El catálogo para elegir sin abrir el código está en notas/iconos.md: al añadir uno, se añade allí. */
export const ICONOS_ANALOGIA = {
  canal: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9.5 5 2.5-5 2.5z"/>',
  platos: '<rect x="5" y="6" width="14" height="3" rx="1.5"/><rect x="4" y="11" width="16" height="3" rx="1.5"/><rect x="6" y="16" width="12" height="3" rx="1.5"/>',
  fila: '<circle cx="8" cy="8" r="2.5"/><circle cx="16.5" cy="8" r="2.5"/><path d="M3.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M13 14.2c.9-.2 1.7-.3 2.5-.3 2.5 0 4.5 2 4.5 5"/>',
  nevera: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 11h12M9 6.5v2M9 14v3"/>',
  idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  tienda: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0"/><path d="M5.5 12.5V20h13v-7.5M10 20v-4.5h4V20"/>',
  libro: '<path d="M12 6.5C10.5 5 8 4.2 4 4.2V18c4 0 6.5.8 8 2.3 1.5-1.5 4-2.3 8-2.3V4.2c-4 0-6.5.8-8 2.3z"/><path d="M12 6.5v13.8"/>',
  examen: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 8h7M8.5 12h3M9 16.5l1.8 1.8 3.7-3.8"/>',
  llave: '<circle cx="8" cy="16" r="4"/><path d="m11 13 9-9M16 8l3 3M13.5 10.5l2 2"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
  semaforo: '<rect x="8" y="2.5" width="8" height="19" rx="3"/><path d="M12 7h.01M12 12h.01M12 17h.01"/>',
  sobre: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/>',
  fabrica: '<path d="M3 20V11l6 3.5V11l6 3.5V5h4v15z"/><path d="M7 17.5h1M12 17.5h1M17 9h.01"/>',
  receta: '<path d="M4 11h16v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M2.5 11h19M9 7.5c0-1.5 1-1.5 1-3.5M14 7.5c0-1.5 1-1.5 1-3.5"/>',
  mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  caja: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  arbol: '<circle cx="12" cy="4.5" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="4" cy="19.5" r="1.7"/><circle cx="10" cy="19.5" r="1.7"/><circle cx="14" cy="19.5" r="1.7"/><circle cx="20" cy="19.5" r="1.7"/><path d="m10.6 6.1-2.2 4.3M13.4 6.1l2.2 4.3M6.2 13.9l-1.4 4M7.8 13.9l1.4 4M16.2 13.9l-1.4 4M17.8 13.9l1.4 4"/>',
  red: '<circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="5.5" r="2"/><circle cx="19" cy="5.5" r="2"/><circle cx="5" cy="18.5" r="2"/><circle cx="19" cy="18.5" r="2"/><path d="m6.6 7 3.7 3.6M17.4 7l-3.7 3.6M6.6 17l3.7-3.6M17.4 17l-3.7-3.6"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  balanza: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="m5 7-2.5 7a2.5 2 0 0 0 5 0zM19 7l-2.5 7a2.5 2 0 0 0 5 0z"/>',
  puente: '<path d="M2 14h20M4 14v6M12 14v6M20 14v6"/><path d="M4 14c3-8 13-8 16 0"/>',
  capas: '<path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
  engranaje: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  escudo: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5M12 3.5h.01M9 13h.01M15 13h.01M9.5 16.5h5M2.5 12.5v3M21.5 12.5v3"/>',
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
  mensaje: '<path d="M4 5h16v11H11l-4 3.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  datos: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  ramas: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7v10M18 11c0 4-6 3-12 6"/>',
  bucle: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18.5 3v4h-4M5.5 21v-4h4"/>',
  camion: '<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  nube: '<path d="M7 19a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10.5 4.2 4.2 0 0 1 17.5 19z"/>',
  rayo: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  trueque: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  sombrero: '<path d="M6 15c0-6 2.2-9 6-9s6 3 6 9"/><path d="M2.5 15h19M6 15v2.5h12V15"/>',
};

/** Trazos de los títulos de bloque y de las viñetas. */
const TRAZOS = {
  aviso: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4M12 17v.5"/>',
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  no: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  codigo: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>',
  comparar: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M12 10v9"/>',
  pasos: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  recordar: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  ...ICONOS_ANALOGIA,
} as const;
type Trazo = keyof typeof TRAZOS;
const ico = (n: Trazo, clase = 'ico'): string => `<svg class="${clase}" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

/** ¿Este concepto ya está en bloques? Si no, se enseña su `desarrollo`. */
export const conBloques = (c: Concepto): boolean => c.idea !== undefined;

/** La entradilla «En una frase», que va en la cabecera, bajo el resumen. */
export function ideaHtml(c: Concepto): string {
  return c.idea ? `<div class="idea"><small>${escapar(t('bloques.en_una_frase'))}</small><p>${md(c.idea)}</p></div>` : '';
}

interface Entrada { id: string; titulo: string }

/** Las secciones de texto, en orden, con el título que lleva su entrada del índice «En esta página». */
export function entradasBloques(c: Concepto): Entrada[] {
  if (!conBloques(c)) return [];
  const ejemplo = c.ejemplo?.tipo === 'codigo' ? t('bloques.en_codigo') : t('bloques.frente_a_frente');
  return [
    ...(c.analogia ? [{ id: 'analogia', titulo: t('bloques.piensalo_asi') }] : []),
    ...(c.pasos ? [{ id: 'como', titulo: t('bloques.como_funciona') }] : []),
    ...(c.ejemplo ? [{ id: 'ejemplo', titulo: ejemplo }] : []),
    ...(c.error_tipico ? [{ id: 'error', titulo: t('bloques.error_tipico') }] : []),
    ...(c.cuando ? [{ id: 'cuando', titulo: t('bloques.cuando_si_no') }] : []),
    ...(c.detalles?.length ? [{ id: 'detalles', titulo: t('bloques.para_ir_mas_lejos') }] : []),
    { id: 'recordar', titulo: t('bloques.para_recordar') },
  ];
}

const seccion = (id: string, icono: Trazo, titulo: string, cuerpo: string): string =>
  `<section class="bloque" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h"><span class="ico-t">${ico(icono)}</span>${escapar(titulo)}</h2>${cuerpo}</section>`;

function analogia(c: Concepto): string {
  const a = c.analogia;
  if (!a) return '';
  const items = a.items.map((it) => `<div class="anal"><div class="anal-ico">${ico((it.icono in ICONOS_ANALOGIA ? it.icono : 'idea') as Trazo)}</div>
    <div><h3>${md(it.titulo)}</h3><p>${md(it.texto)}</p></div></div>`).join('');
  const aviso = a.origen === 'editorial' ? `<p class="anal-origen">${escapar(t('bloques.analogia_editorial'))}</p>` : '';
  return seccion('analogia', 'idea', t('bloques.piensalo_asi'),
    `<div class="analogias${a.items.length > 1 ? ' dos' : ''}">${items}</div>${aviso}`);
}

function ejemplo(c: Concepto): string {
  const e = c.ejemplo;
  if (!e) return '';
  const intro = e.intro ? `<p class="ej-intro">${md(e.intro)}</p>` : '';
  let cuerpo: string;
  if (e.tipo === 'codigo' && e.variantes?.length) {
    const etiq = (i: number): string => `${c.id}-v${i}`;
    const tabs = e.variantes.map((v, i) => `<button type="button" role="tab" id="${etiq(i)}-t" aria-controls="${etiq(i)}-p" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${md(v.etiqueta)}</button>`).join('');
    const paneles = e.variantes.map((v, i) => `<div id="${etiq(i)}-p" role="tabpanel" aria-labelledby="${etiq(i)}-t"${i ? ' hidden' : ''}>
      <pre tabindex="0"><code>${resaltar(v.codigo)}</code></pre>${v.nota ? `<div class="cod-nota">${md(v.nota)}</div>` : ''}</div>`).join('');
    cuerpo = `${intro}<div class="cod" data-codigo>
      <div class="cod-bar"><div class="cod-tabs" role="tablist" aria-label="${escapar(t('bloques.variantes'))}">${tabs}</div>
      <button class="btn fantasma cod-copiar" type="button" data-copiar>${ico('copiar')}<span>${escapar(t('bloques.copiar'))}</span></button></div>${paneles}</div>
      ${e.aviso_codigo ? `<p class="aviso-cod">${md(e.aviso_codigo)}</p>` : ''}`;
  } else {
    const cols = e.columnas ?? [];
    const th = cols.map((x) => `<th scope="col">${md(x)}</th>`).join('');
    const filas = (e.filas ?? []).map((f) => `<tr><th scope="row">${md(f.criterio)}</th>${f.valores.map((v, i) => `<td data-col="${escapar(cols[i] ?? '')}">${md(v)}</td>`).join('')}</tr>`).join('');
    cuerpo = `${intro}<table class="comp"><thead><tr><th scope="col"><span class="oculto">${escapar(t('bloques.aspecto'))}</span></th>${th}</tr></thead><tbody>${filas}</tbody></table>`;
  }
  return seccion('ejemplo', e.tipo === 'codigo' ? 'codigo' : 'comparar', e.titulo, cuerpo);
}

function cuando(c: Concepto): string {
  const q = c.cuando;
  if (!q) return '';
  const lis = (xs: string[], icono: Trazo): string => xs.map((x) => `<li>${ico(icono)}${md(x)}</li>`).join('');
  const dos = !!q.no?.length;
  const noTitulo = t(`bloques.${q.no_titulo === 'ojo_con' ? 'ojo_con' : 'cuando_no'}`);
  return seccion('cuando', 'ok', t('bloques.cuando_si_no'), `<div class="cuando${dos ? ' dos' : ''}">
    <div class="cu si"><h3>${ico('ok')}${escapar(t('bloques.cuando_usarlo'))}</h3><ul>${lis(q.si, 'ok')}</ul></div>
    ${dos ? `<div class="cu no"><h3>${ico('aviso')}${escapar(noTitulo)}</h3><ul>${lis(q.no!, 'no')}</ul></div>` : ''}</div>`);
}

/** El cuerpo: de «Piénsalo así» a «Para recordar». La cabecera, la máquina y lo que va después lo pone main.ts. */
export function bloquesHtml(c: Concepto): string {
  const error = c.error_tipico
    ? seccion('error', 'aviso', t('bloques.error_tipico'), `<div class="error"><div class="error-ico">${ico('aviso')}</div><div><h3>${md(c.error_tipico.titulo)}</h3><p>${md(c.error_tipico.texto)}</p></div></div>`)
    : '';
  const detalles = c.detalles?.length
    ? seccion('detalles', 'mas', t('bloques.para_ir_mas_lejos'), `<div class="det">${c.detalles.map((d) =>
      `<details><summary>${md(d.titulo)}${ico('chev')}</summary><div class="det-cuerpo"><p>${md(d.texto)}</p></div></details>`).join('')}</div>`)
    : '';
  const pasos = c.pasos
    ? seccion('como', 'pasos', t('bloques.como_funciona'), `<ol class="pasos">${c.pasos.map((p) => `<li><b>${md(p.titulo)}</b><span>${md(p.texto)}</span></li>`).join('')}</ol>`)
    : '';
  const matices = c.matices?.length
    ? `<div class="matices"><b>${escapar(t('bloques.matices'))}</b>${c.matices.map((m) => `<p>${md(m)}</p>`).join('')}</div>`
    : '';
  const recordar = seccion('recordar', 'recordar', t('bloques.para_recordar'),
    `<ul class="recordar">${c.puntos_clave.map((p) => `<li>${ico('ok')}<span>${md(p)}</span></li>`).join('')}</ul>${matices}`);
  return [analogia(c), pasos, ejemplo(c), error, cuando(c), detalles, recordar].join('');
}

/** Comentarios y palabras reservadas. Sobre el texto SIN escapar: se escapa cada trozo, así nada se anida mal. */
function resaltar(codigo: string): string {
  const re = /(\/\/.*$)|\b(interface|class|implements|private|public|readonly|constructor|return|const|let|void|string|number|boolean|new|type|extends|this)\b/gm;
  let salida = '';
  let desde = 0;
  for (const m of codigo.matchAll(re)) {
    salida += escapar(codigo.slice(desde, m.index)) + `<span class="${m[1] ? 'c' : 'k'}">${escapar(m[0])}</span>`;
    desde = m.index! + m[0].length;
  }
  return salida + escapar(codigo.slice(desde));
}

/**
 * Pestañas del código (flechas, Inicio y Fin como en el patrón ARIA) y botón de copiar. Se llama una vez
 * por página de concepto, con el elemento que contiene los bloques.
 */
export function activarBloques(raiz: HTMLElement): void {
  for (const caja of raiz.querySelectorAll<HTMLElement>('[data-codigo]')) {
    const tabs = [...caja.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const paneles = [...caja.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
    const elegir = (i: number, foco = false): void => {
      tabs.forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
      paneles.forEach((p, j) => { p.hidden = i !== j; });
      if (foco) tabs[i]!.focus();
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => elegir(i));
      b.addEventListener('keydown', (e) => {
        const salto = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (salto === null) return;
        e.preventDefault();
        elegir((salto + tabs.length) % tabs.length, true);
      });
    });
    const copiar = caja.querySelector<HTMLButtonElement>('[data-copiar]')!;
    const rotulo = copiar.querySelector('span')!;
    copiar.addEventListener('click', async () => {
      const visible = paneles.find((p) => !p.hidden)?.querySelector('code')?.textContent ?? '';
      try { await navigator.clipboard.writeText(visible); rotulo.textContent = t('bloques.copiado'); }
      catch { rotulo.textContent = t('bloques.no_copiado'); }
      setTimeout(() => { rotulo.textContent = t('bloques.copiar'); }, 1800);
    });
  }
}

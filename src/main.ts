/**
 * App de conceptos: la Tabla (portada con buscador y filtros), la página de concepto, las rutas de estudio y los reels.
 *
 * Una sola página que se repinta al cambiar la ruta del fragmento. La portada de index.html no se
 * reemplaza, solo se le cambia el texto: es lo único que se pinta antes de ejecutar JavaScript y
 * reemplazarla estropearía el LCP. Todo texto visible sale de ui.json vía t().
 *
 * LO QUE PESA SE PIDE CUANDO SE NECESITA. El paquete inicial lleva solo el índice ligero de la Tabla;
 * la ficha completa, la máquina de cada concepto, la paleta ⌘K y Three.js llegan con import().
 *
 * La portada tiene una «cáscara» (buscador, panel de filtros, franja de familias) que se arma una
 * vez y se conserva mientras se filtra: lo que cambia con cada filtro es solo el contenido. Así el
 * foco, el panel abierto y la posición de la página sobreviven a pulsar un filtro.
 */

import './estilos/sitio.css';
import './estilos/app.css';
import {
  CONCEPTOS, FAMILIAS, REELS, RUTAS, cargarConcepto, conceptoPorId, familiaPorId, puntuar, reelDeConcepto, rutaPorId,
  type Concepto, type ConceptoIndice,
} from './app/contenido';
import { acentoDe } from './app/acento';
import { con, escapar } from './app/html';
import { activarBloques, bloquesHtml, conBloques, entradasBloques, ideaHtml } from './app/bloques';
import { alCambiarRuta, enlace, rutaActual, type RutaActual } from './app/rutas';
import { alCambiarTema, cambiarTema, temaActual } from './app/tema';
import { t } from './app/textos';
import { registrarAcentos } from './vis/lenguaje';
import { montarMaquina, type Montaje } from './vis/montaje';
import { desmontarCarrusel, ponerCarrusel } from './reels/carrusel';
import { paginaReels } from './reels/pagina';
import { activarReels, botonesReel, soltarReels } from './reels/reel';

registrarAcentos(Object.fromEntries(FAMILIAS.map((f) => [f.id, f.color_acento])));

const cabeceraEl = document.querySelector<HTMLElement>('#cabecera')!;
const portadaEl = document.querySelector<HTMLElement>('.portada')!;
const sitio = document.querySelector<HTMLElement>('#app')!;

/** Conceptos por familia que enseña la portada en «Todas»; con cualquier filtro se ven todos. */
const POR_FAMILIA = 4;

const parrafos = (texto: string): string => texto.split('\n\n').map((p) => `<p>${escapar(p)}</p>`).join('');
/** La primera frase del resumen: es lo que enseña la tarjeta, sin texto nuevo en el contenido. */
const primeraFrase = (s: string): string => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s;

/** Iconos de trazo (24×24). Son adornos: el texto o la etiqueta accesible siempre van aparte. */
const TRAZOS = {
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  filtros: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  atras: '<path d="m15 5-7 7 7 7"/>',
  siguiente: '<path d="m9 5 7 7-7 7"/>',
  externo: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M17 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1H10"/>',
} as const;
const ico = (n: keyof typeof TRAZOS): string => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

/** Pictograma de cada tipo de máquina. Es un adorno: el nombre del tipo siempre va escrito al lado. */
const PICTOGRAMA: Record<string, string> = {
  flujo: '→', estructura: '▦', simulador: '◔', comparar: '⇄', ciclo: '↻', codigo: '{ }', espacial: '◈',
};
const TIPOS = Object.keys(PICTOGRAMA);

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

function cabecera(): string {
  return `
    <header class="top"><div class="top-in">
      <a class="logo" href="${enlace({ vista: 'portada' })}">${escapar(t('sitio.titulo'))}</a>
      <div class="top-der">
        ${REELS.length ? `<a class="enlace-reels" href="${enlace({ vista: 'reels' })}">${escapar(t('reels.menu'))}</a>` : ''}
        <button type="button" class="btn-buscar" data-accion="buscar" aria-label="${escapar(t('portada.buscar_boton'))}" aria-keyshortcuts="Control+K Meta+K">
          ${ico('lupa')}<span class="solo-esc">${escapar(t('portada.buscar_boton'))}</span><kbd class="solo-esc" aria-hidden="true">${MAC ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <button type="button" class="btn-icono" data-accion="idioma" data-idioma="${escapar(t('ui.idioma_otro'))}" lang="${escapar(t('ui.idioma_otro'))}" aria-label="${escapar(t('ui.idioma'))}"><span class="cod-idioma" aria-hidden="true">${escapar(t('ui.idioma_codigo'))}</span></button>
        <button type="button" class="btn-icono" data-accion="tema" aria-label="${escapar(t('ui.tema'))}">${ico(temaActual() === 'oscuro' ? 'sol' : 'luna')}</button>
      </div>
    </div></header>`;
}

/** Canal fuente del sitio. */
const CANAL = 'https://www.youtube.com/channel/UCIngE8MfiNPKeLTl34P44OQ';

/** El idioma se guarda y se recarga: `lang` y ui.json se resuelven antes de pintar, y el fragmento (la ruta) se conserva. */
function cambiarIdioma(idioma: string): void {
  if (idioma === document.documentElement.lang) return;
  try { localStorage.setItem('idioma', idioma); } catch { /* sin almacenamiento: la recarga vuelve al idioma del navegador */ }
  location.reload();
}

function pie(): string {
  const actual = document.documentElement.lang;
  const idiomaBtn = (codigo: string, nombre: string): string =>
    `<li><button type="button" class="pie-btn" data-accion="idioma" data-idioma="${codigo}" lang="${codigo}"${codigo === actual ? ' aria-current="true"' : ''}>${escapar(nombre)}</button></li>`;
  return `
    <footer class="pie">
      <div class="pie-cols">
        <div>
          <p class="pie-nombre">${escapar(t('sitio.titulo'))}</p>
          <p class="pie-desc">${escapar(t('pie.descripcion'))}</p>
        </div>
        <nav aria-labelledby="pie-explorar">
          <h2 id="pie-explorar">${escapar(t('pie.explorar'))}</h2>
          <ul>
            <li><a href="${enlace({ vista: 'portada' })}">${escapar(t('pie.todos'))}</a></li>
            ${REELS.length ? `<li><a href="${enlace({ vista: 'reels' })}">${escapar(t('reels.menu'))}</a></li>` : ''}
            <li><button type="button" class="pie-btn" data-accion="buscar">${escapar(t('portada.buscar'))}</button></li>
          </ul>
        </nav>
        <nav aria-labelledby="pie-rutas">
          <h2 id="pie-rutas">${escapar(t('portada.rutas'))}</h2>
          <ul>${RUTAS.map((r) => `<li><a href="${enlace({ vista: 'ruta', id: r.id })}">${escapar(r.nombre)}</a></li>`).join('')}</ul>
        </nav>
        <div>
          <h2>${escapar(t('pie.fuente'))}</h2>
          <ul>
            <li><a href="${CANAL}" target="_blank" rel="noopener">${escapar(t('pie.canal'))}${ico('externo')}<span class="oculto"> ${escapar(t('concepto.abre_fuera'))}</span></a></li>
          </ul>
          <p class="pie-nota-fuente">${escapar(t('pie.canal_nota'))}</p>
          <h2 id="pie-idioma" class="pie-sub">${escapar(t('pie.idioma'))}</h2>
          <ul aria-labelledby="pie-idioma">${idiomaBtn('es', t('pie.idioma_es'))}${idiomaBtn('en', t('pie.idioma_en'))}</ul>
        </div>
      </div>
      <p class="pie-aviso"><span>${escapar(t('pie.aviso'))}</span><span>${escapar(t('pie.creditos'))}</span></p>
    </footer>`;
}

function ponerPortada(titulo: string, entradilla: string): void {
  portadaEl.hidden = false;
  const h1 = portadaEl.querySelector('h1')!;
  const p = portadaEl.querySelector('p')!;
  if (h1.textContent !== titulo) h1.textContent = titulo;
  if (p.textContent !== entradilla) p.textContent = entradilla;
  p.hidden = entradilla === '';
}

/* ---------------------------------------------------------------- tarjeta -- */

/** Tarjeta en escritorio, fila en móvil. Sin minutos: lo que se ve es el símbolo, el título y una frase. */
function tarjeta(c: ConceptoIndice, ruta?: string): string {
  const tipo = c.tipo && PICTOGRAMA[c.tipo] ? c.tipo : '';
  return `
    <li style="--acento: ${acentoDe(c.familia_id)}">
      <a class="card" href="${enlace({ vista: 'concepto', id: c.id, ruta })}">
        <span class="card-sim" aria-hidden="true">${escapar(c.simbolo)}</span>
        <span class="card-cuerpo">
          <span class="card-tit">${escapar(c.titulo)}</span>
          <span class="card-res">${escapar(primeraFrase(c.resumen))}</span>
          ${tipo ? `<span class="card-tipo"><i aria-hidden="true">${PICTOGRAMA[tipo]}</i>${escapar(t(`tipos.${tipo}`))}${reelDeConcepto(c.id) ? `<span class="card-reel"><i aria-hidden="true">▶</i>${escapar(t('reels.marca'))}</span>` : ''}</span>` : ''}
        </span>
        <span class="card-flecha" aria-hidden="true">${ico('siguiente')}</span>
      </a>
    </li>`;
}

/* ---------------------------------------------------------------- portada -- */

/** El oyente de «clic fuera» del panel vive en el documento: se suelta al armar otra cáscara. */
let bajaPanel: AbortController | null = null;
let vigilantePegada: IntersectionObserver | null = null;

/** Una opción del panel de tipos. Se crea una vez; rellenarPortada solo actualiza su estado y su cuenta. */
const opcion = (valor: string, glifo: string, texto: string): string => `
  <label class="op"><input type="radio" name="tipo" value="${valor}" />
    <span class="op-in"><i aria-hidden="true">${glifo}</i><span class="op-t">${escapar(texto)}</span><span class="op-n"></span></span></label>`;

/** La cáscara de la portada: se arma una vez y los filtros solo rellenan lo de dentro. */
function armarPortada(): void {
  sitio.innerHTML = `
    <div id="reels-hueco"></div>
    <div class="herr-centinela" id="herr-centinela" aria-hidden="true"></div>
    <div class="herr" id="herr">
      <div class="barra">
        <form class="buscar" role="search">
          ${ico('lupa')}
          <label class="oculto" for="q">${escapar(t('portada.buscar'))}</label>
          <input id="q" type="search" placeholder="${escapar(t('portada.marcador'))}" autocomplete="off" />
        </form>
        <div class="filtros-wrap">
          <button class="btn-filtros" type="button" id="btn-filtros" aria-expanded="false" aria-controls="panel">
            ${ico('filtros')}<span>${escapar(t('portada.filtros'))}</span><span class="insignia" id="insignia" hidden></span>
          </button>
          <div class="scrim" id="scrim" hidden></div>
          <div class="panel" id="panel" role="dialog" aria-label="${escapar(t('portada.filtros_titulo'))}" hidden>
            <div class="panel-cab">
              <h2>${escapar(t('portada.filtros_titulo'))}</h2>
              <button class="btn-icono peque" type="button" id="cerrar-panel" aria-label="${escapar(t('portada.cerrar'))}">${ico('cerrar')}</button>
            </div>
            <fieldset><legend>${escapar(t('portada.tipos_titulo'))}</legend><div class="ops" id="ops">${opcion('', '', t('portada.todos_tipos'))}${TIPOS.filter((tp) => CONCEPTOS.some((c) => c.tipo === tp)).map((tp) => opcion(tp, PICTOGRAMA[tp]!, t(`tipos.${tp}`))).join('')}</div></fieldset>
            <div class="panel-pie">
              <a class="btn sec" id="limpiar-panel" href="#/">${escapar(t('portada.limpiar'))}</a>
              <button class="btn pri" type="button" id="aplicar-panel"></button>
            </div>
          </div>
        </div>
      </div>
      <div class="rail-wrap"><nav class="rail" id="rail" aria-label="${escapar(t('portada.familias_aria'))}"></nav></div>
      <div class="estado">
        <p class="resultado" id="resultado" role="status"></p>
        <div class="activos" id="activos" aria-label="${escapar(t('portada.activos'))}"></div>
      </div>
    </div>
    <div id="secciones"></div>
    <section class="rutas">
      <h2>${escapar(t('portada.rutas'))}</h2>
      <ul>${RUTAS.map((r) => `
        <li><a href="${enlace({ vista: 'ruta', id: r.id })}"><strong>${escapar(r.nombre)}</strong>
          <span>${escapar(r.descripcion)}</span>
          <small>${escapar(con(t('portada.conceptos_ruta'), { n: r.conceptos.length }))}</small></a></li>`).join('')}</ul>
    </section>
    ${pie()}`;

  // La barra gana filo y sombra solo cuando está pegada: el centinela que la precede sale por arriba de la cabecera.
  vigilantePegada?.disconnect();
  const herr = sitio.querySelector<HTMLElement>('#herr')!;
  vigilantePegada = new IntersectionObserver(([e]) => herr.classList.toggle('pegada', !e!.isIntersecting && e!.boundingClientRect.top < 0),
    { rootMargin: `-${cabeceraEl.offsetHeight}px 0px 0px 0px` });
  vigilantePegada.observe(sitio.querySelector('#herr-centinela')!);

  const campo = sitio.querySelector<HTMLInputElement>('#q')!;
  // La búsqueda cambia la ruta sin llenar el historial; el campo es el mismo, así que el foco no se pierde.
  let espera = 0;
  campo.addEventListener('input', () => {
    clearTimeout(espera);
    espera = window.setTimeout(() => {
      const r = rutaActual();
      history.replaceState(null, '', enlace({ vista: 'portada', busqueda: campo.value, familia: r.familia, tipo: r.tipo }));
      pintar();
    }, 200);
  });
  campo.form!.addEventListener('submit', (e) => e.preventDefault());

  const panel = sitio.querySelector<HTMLElement>('#panel')!;
  const boton = sitio.querySelector<HTMLButtonElement>('#btn-filtros')!;
  const scrim = sitio.querySelector<HTMLElement>('#scrim')!;
  const abrir = (v: boolean): void => {
    panel.hidden = !v;
    scrim.hidden = !v;
    boton.setAttribute('aria-expanded', String(v));
    if (v) (panel.querySelector<HTMLElement>('input:checked') ?? panel.querySelector<HTMLElement>('button'))?.focus();
    else if (panel.contains(document.activeElement)) boton.focus();
  };
  boton.addEventListener('click', () => abrir(panel.hidden));
  scrim.addEventListener('click', () => abrir(false));
  sitio.querySelector('#cerrar-panel')!.addEventListener('click', () => abrir(false));
  sitio.querySelector('#aplicar-panel')!.addEventListener('click', () => abrir(false));
  panel.addEventListener('change', (e) => {
    const r = rutaActual();
    const valor = (e.target as HTMLInputElement).value;
    location.hash = enlace({ vista: 'portada', busqueda: r.busqueda, familia: r.familia, tipo: valor || undefined });
  });
  // Esc cierra; Tab no se escapa del panel; un clic fuera lo cierra (en escritorio el velo es transparente).
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focables = [...panel.querySelectorAll<HTMLElement>('input:checked, button, a[href]')].filter((x) => !x.hasAttribute('disabled'));
    const primero = focables[0];
    const ultimo = focables[focables.length - 1];
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo?.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero?.focus(); }
  });
  bajaPanel?.abort();
  bajaPanel = new AbortController();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) abrir(false); }, { signal: bajaPanel.signal });
  document.addEventListener('pointerdown', (e) => {
    if (panel.hidden) return;
    const d = e.target as Node;
    if (!panel.contains(d) && !boton.contains(d)) abrir(false);
  }, { signal: bajaPanel.signal });
}

/** Rellena lo que depende de la ruta: franja de familias, panel, recuento, filtros activos y conceptos. */
function rellenarPortada(ruta: RutaActual): void {
  ponerPortada(t('sitio.titular'), t('sitio.entradilla'));
  // Un tipo que no existe (enlace viejo o escrito a mano) no filtra: mejor todo que una portada vacía.
  const tipo = ruta.tipo && TIPOS.includes(ruta.tipo) ? ruta.tipo : undefined;
  const familia = ruta.familia && familiaPorId(ruta.familia) ? ruta.familia : undefined;
  const q = ruta.busqueda ?? '';

  const campo = sitio.querySelector<HTMLInputElement>('#q')!;
  if (campo.value !== q && document.activeElement !== campo) campo.value = q;

  const puntuados = CONCEPTOS.map((c) => ({ c, p: puntuar(c, q) })).filter((x) => x.p > 0);
  const deTipo = (c: ConceptoIndice) => !tipo || c.tipo === tipo;
  const deFamilia = (c: ConceptoIndice) => !familia || c.familia_id === familia;
  const lista = puntuados.filter((x) => deFamilia(x.c) && deTipo(x.c));
  if (q) lista.sort((a, b) => b.p - a.p);
  const n = lista.length;
  const sinFiltro = !q && !familia && !tipo;

  // El carrusel solo en la portada limpia: quien filtra quiere la Tabla. Está encima del buscador,
  // así que al ponerlo o quitarlo se compensa el scroll para que lo que se miraba no salte.
  const herr = sitio.querySelector<HTMLElement>('#herr')!;
  const centinela = sitio.querySelector<HTMLElement>('#herr-centinela')!;
  const antes = centinela.getBoundingClientRect().top;
  ponerCarrusel(sitio.querySelector<HTMLElement>('#reels-hueco')!, sinFiltro);
  if (antes < cabeceraEl.offsetHeight + herr.offsetHeight) scrollBy(0, centinela.getBoundingClientRect().top - antes);

  // Franja de familias: el contador es lo que se vería al pulsar (respeta tipo y búsqueda).
  const cuentaFam = (id: string) => puntuados.filter((x) => deTipo(x.c) && x.c.familia_id === id).length;
  const base = (f?: string) => enlace({ vista: 'portada', busqueda: q, familia: f, tipo });
  const rail = sitio.querySelector<HTMLElement>('#rail')!;
  rail.innerHTML = [
    `<a class="chip" href="${base()}" ${!familia ? 'aria-current="true"' : ''}><span>${escapar(t('portada.todas'))}</span><span class="chip-n">${puntuados.filter((x) => deTipo(x.c)).length}</span></a>`,
    ...FAMILIAS.map((f) => `
      <a class="chip" style="--acento: ${acentoDe(f.id)}" href="${base(f.id)}" ${familia === f.id ? 'aria-current="true"' : ''}>
        <span class="punto" aria-hidden="true"></span><span>${escapar(f.nombre)}</span><span class="chip-n">${cuentaFam(f.id)}</span></a>`),
  ].join('');
  // Centra el chip activo moviendo solo la franja: scrollIntoView bajaba también la página cuando
  // la franja quedaba bajo el pliegue (con el carrusel encima, en móvil).
  const activo = rail.querySelector<HTMLElement>('[aria-current="true"]');
  if (activo) {
    const caja = rail.getBoundingClientRect();
    const chip = activo.getBoundingClientRect();
    rail.scrollLeft += chip.left + chip.width / 2 - (caja.left + caja.width / 2);
  }

  // Panel de tipos, con lo que daría cada uno.
  const cuentaTipo = (tp: string) => puntuados.filter((x) => deFamilia(x.c) && x.c.tipo === tp).length;
  const ops = sitio.querySelector('#ops')!;
  ops.querySelectorAll<HTMLInputElement>('input').forEach((i) => {
    i.checked = i.value === (tipo ?? '');
    const cuenta = i.value ? cuentaTipo(i.value) : puntuados.filter((x) => deFamilia(x.c)).length;
    i.closest('.op')!.querySelector('.op-n')!.textContent = String(cuenta);
    // Un tipo que con esta familia y búsqueda no daría nada no se puede elegir: nada de «Ver 0 conceptos».
    i.disabled = cuenta === 0 && !i.checked;
  });
  const insignia = sitio.querySelector<HTMLElement>('#insignia')!;
  insignia.hidden = !tipo;
  insignia.textContent = tipo ? '1' : '';
  const aplicar = sitio.querySelector<HTMLButtonElement>('#aplicar-panel')!;
  aplicar.textContent = con(t('portada.aplicar'), { n });
  aplicar.disabled = n === 0;
  sitio.querySelector('#limpiar-panel')!.setAttribute('href', enlace({ vista: 'portada', busqueda: q, familia }));

  // Recuento anunciado y filtros activos, quitables uno a uno.
  sitio.querySelector('#resultado')!.innerHTML =
    `<strong>${sinFiltro ? CONCEPTOS.length : n}</strong> ${escapar(con(t('portada.conceptos_palabra'), { n: sinFiltro ? CONCEPTOS.length : n }))}`;
  const pill = (nombre: string, quitar: string) => `
    <span class="pill-act">${escapar(nombre)}
      <a href="${quitar}" aria-label="${escapar(con(t('portada.quitar_filtro'), { nombre }))}">${ico('cerrar')}</a></span>`;
  sitio.querySelector('#activos')!.innerHTML =
    (familia ? pill(familiaPorId(familia)!.nombre, enlace({ vista: 'portada', busqueda: q, tipo })) : '') +
    (tipo ? pill(t(`tipos.${tipo}`), enlace({ vista: 'portada', busqueda: q, familia })) : '') +
    (!sinFiltro ? `<a class="limpiar" href="${enlace({ vista: 'portada' })}">${escapar(t('portada.limpiar'))}</a>` : '');

  // Los conceptos. En «Todas» y sin búsqueda, un adelanto por familia y el enlace a verla entera.
  const grupos = q
    ? [{ id: '', nombre: con(t('portada.resultados'), { n }), items: lista.map((x) => x.c) }]
    : FAMILIAS.map((f) => ({ id: f.id, nombre: f.nombre, items: lista.map((x) => x.c).filter((c) => c.familia_id === f.id) }))
        .filter((g) => g.items.length);
  sitio.querySelector('#secciones')!.innerHTML = n
    ? grupos.map((g) => {
        const visibles = sinFiltro ? g.items.slice(0, POR_FAMILIA) : g.items;
        return `
        <section class="fam" ${g.id ? `style="--acento: ${acentoDe(g.id)}" aria-labelledby="h-${g.id}"` : ''}>
          <header class="fam-cab">
            ${g.id ? '<span class="punto" aria-hidden="true"></span>' : ''}<h2 ${g.id ? `id="h-${g.id}"` : ''}>${escapar(g.nombre)}</h2>
            ${g.id ? `<span class="fam-n">${g.items.length}</span>` : ''}
            ${sinFiltro && g.items.length > POR_FAMILIA ? `<a class="enlace-ver" href="${base(g.id)}">${escapar(con(t('portada.ver_n'), { n: g.items.length }))}<span aria-hidden="true"> →</span></a>` : ''}
          </header>
          ${g.id ? `<p class="fam-desc">${escapar(familiaPorId(g.id)?.descripcion ?? '')}</p>` : ''}
          <ul class="rejilla">${visibles.map((c) => tarjeta(c)).join('')}</ul>
        </section>`;
      }).join('')
    : `<p class="vacio" role="status">${escapar(t('portada.sin_resultados'))}
         <a href="${enlace({ vista: 'portada' })}">${escapar(t('portada.ver_todos'))}</a></p>`;
}

function pintarPortada(ruta: RutaActual): void {
  if (!sitio.querySelector('#herr')) armarPortada();
  rellenarPortada(ruta);
}

/* --------------------------------------------------------------- concepto -- */

/** Anterior y siguiente dentro de una ruta de estudio, al final de la página. */
function pagerRuta(c: Concepto, idRuta?: string): string {
  const r = idRuta ? rutaPorId(idRuta) : undefined;
  const n = r?.conceptos.indexOf(c.id) ?? -1;
  if (!r || n < 0) return '';
  const vecino = (id: string | undefined, etiqueta: string, der: boolean) => {
    const v = id ? conceptoPorId(id) : undefined;
    return v ? `<a class="pg${der ? ' der' : ''}" href="${enlace({ vista: 'concepto', id: v.id, ruta: r.id })}"><small>${escapar(etiqueta)}</small><span>${escapar(v.titulo)}</span></a>` : '';
  };
  return `<nav class="pager" aria-label="${escapar(t('concepto.ruta_aria'))}">
    <p class="pager-ruta"><a href="${enlace({ vista: 'ruta', id: r.id })}">${escapar(con(t('concepto.ruta'), { nombre: r.nombre, n: n + 1, total: r.conceptos.length }))}</a></p>
    <div class="pager-bt">${vecino(r.conceptos[n - 1], t('concepto.anterior'), false)}${vecino(r.conceptos[n + 1], t('concepto.siguiente'), true)}</div></nav>`;
}

/** La máquina viva del concepto abierto. Se suelta al salir: libera su contexto, su bucle y sus oyentes. */
let maquinaViva: Montaje | null = null;
let vigilanteToc: IntersectionObserver | null = null;
function soltarMaquina(): void {
  maquinaViva?.destruir();
  maquinaViva = null;
  vigilanteToc?.disconnect();
  vigilanteToc = null;
}

/** «En esta página»: salta a la sección sin tocar el fragmento (que es la ruta) y marca la que se lee. */
function activarIndice(): void {
  const enlaces = [...sitio.querySelectorAll<HTMLAnchorElement>('.toc a[data-ir]')];
  const secciones = enlaces.map((a) => sitio.querySelector<HTMLElement>(`#${a.dataset.ir}`)).filter((x): x is HTMLElement => !!x);
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const a of enlaces) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      sitio.querySelector<HTMLElement>(`#${a.dataset.ir}`)?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
    });
  }
  const marcar = (id: string): void => enlaces.forEach((a) => {
    if (a.dataset.ir === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  vigilanteToc = new IntersectionObserver((entradas) => {
    const visible = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (visible) marcar(visible.target.id);
  }, { rootMargin: '-15% 0px -70% 0px' });
  secciones.forEach((s) => vigilanteToc!.observe(s));
  marcar('maquina');
}

async function pintarConcepto(ruta: RutaActual): Promise<void> {
  const idx = conceptoPorId(ruta.id ?? '');
  if (!idx) { location.hash = enlace({ vista: 'portada' }); return; }
  const c = await cargarConcepto(idx.id);
  // Mientras llegaba la ficha el visitante pudo irse a otra parte: pintar ahora pisaría esa pantalla.
  if (!c || rutaActual().id !== idx.id || rutaActual().vista !== 'concepto') return;
  soltarMaquina();
  const fam = familiaPorId(c.familia_id);
  portadaEl.hidden = true;
  const tipo = idx.tipo && PICTOGRAMA[idx.tipo] ? idx.tipo : '';
  const relacionados = c.relacionados.map((id) => conceptoPorId(id)).filter((x): x is ConceptoIndice => !!x);
  // Con reel, la cabecera es suya y el vídeo fuente baja al final como sugerencia.
  const reel = reelDeConcepto(c.id);
  const botonVideo = (texto: string): string =>
    `<a class="btn sec video" href="${escapar(c.video.url)}" target="_blank" rel="noopener">${ico('externo')}<span>${escapar(texto)}</span><span class="oculto"> ${escapar(t('concepto.abre_fuera'))}</span></a>`;

  // El esqueleto es fijo: migas → cabecera → máquina → qué estás viendo → explicación → puntos →
  // matices → relacionados → fuente → ruta.
  const bloques = conBloques(c);
  const secciones: Array<{ id: string; titulo: string; oculta?: boolean }> = [
    { id: 'maquina', titulo: t('concepto.maquina') },
    { id: 'vision', titulo: t('concepto.que_estas_viendo'), oculta: true },
    ...(bloques
      ? entradasBloques(c)
      : [
        { id: 'explicacion', titulo: t('concepto.explicacion') },
        { id: 'puntos', titulo: t('concepto.puntos') },
        ...(c.matices?.length ? [{ id: 'matices', titulo: t('concepto.matices') }] : []),
      ]),
    ...(relacionados.length ? [{ id: 'relacionados', titulo: t('concepto.relacionados') }] : []),
  ];

  sitio.innerHTML = `
    <div class="concepto" style="--acento: ${acentoDe(c.familia_id)}">
      <article class="col">
        <nav class="migas" aria-label="${escapar(t('concepto.migas'))}">
          <a href="${enlace({ vista: 'portada' })}">${ico('atras')}<span>${escapar(t('portada.tabla'))}</span></a>
          <span aria-hidden="true">/</span>
          <a class="miga-fam" href="${enlace({ vista: 'portada', familia: c.familia_id })}"><span class="punto" aria-hidden="true"></span>${escapar(fam?.nombre ?? '')}</a>
        </nav>
        <header class="cab">
          <div class="cab-meta">
            <span class="card-sim grande" aria-hidden="true">${escapar(c.simbolo)}</span>
            ${tipo ? `<span class="tag"><i aria-hidden="true">${PICTOGRAMA[tipo]}</i>${escapar(t(`tipos.${tipo}`))}</span>` : ''}
          </div>
          <h1>${escapar(c.titulo)}</h1>
          ${conBloques(c) ? '' : `<p class="resumen">${escapar(c.resumen)}</p>`}
          ${ideaHtml(c)}
          <div class="cab-acc">${reel ? botonesReel(reel) : botonVideo(t('concepto.ver_video'))}</div>
        </header>
        <section class="maq" id="maquina" aria-labelledby="h-maquina">
          <div class="maq-cab"><h2 id="h-maquina">${escapar(t('concepto.maquina'))}</h2></div>
          <div class="vis-hueco" data-pieza="${escapar(c.id)}"></div>
        </section>
        <section id="vision" class="bloque vision" data-vision hidden><h2>${escapar(t('concepto.que_estas_viendo'))}</h2></section>
        ${bloques ? bloquesHtml(c) : `<section id="explicacion" class="bloque prosa"><h2>${escapar(t('concepto.explicacion'))}</h2>${parrafos(c.desarrollo ?? '')}</section>
        <section id="puntos" class="bloque"><h2>${escapar(t('concepto.puntos'))}</h2>
          <ul class="lista">${c.puntos_clave.map((p) => `<li>${escapar(p)}</li>`).join('')}</ul></section>
        ${c.matices?.length ? `<section id="matices" class="bloque"><h2>${escapar(t('concepto.matices'))}</h2>
          <ul class="lista">${c.matices.map((m) => `<li>${escapar(m)}</li>`).join('')}</ul></section>` : ''}`}
        ${relacionados.length ? `<section id="relacionados" class="bloque"><h2>${escapar(t('concepto.relacionados'))}</h2>
          <ul class="rejilla rel">${relacionados.map((r) => tarjeta(r, ruta.ruta)).join('')}</ul></section>` : ''}
        ${reel ? `<section class="bloque mas-fondo" aria-labelledby="h-mas-fondo"><h2 id="h-mas-fondo">${escapar(t('reels.mas_fondo'))}</h2>
          <p>${botonVideo(t('reels.video_fuente'))}</p>
          <p class="fuente">${escapar(con(t('reels.fuente_titulo'), { titulo: c.video.titulo }))}</p></section>`
      : `<p class="fuente">${escapar(con(t('concepto.fuente'), { titulo: c.video.titulo }))}</p>`}
        ${c.tambien_en?.length ? `<p class="fuente">${escapar(t('concepto.tambien'))}: ${c.tambien_en.map((v) => escapar(v.titulo)).join(' · ')}</p>` : ''}
        ${pagerRuta(c, ruta.ruta)}
      </article>
      <aside class="toc" aria-label="${escapar(t('concepto.en_esta_pagina'))}"><p>${escapar(t('concepto.en_esta_pagina'))}</p>
        <ol>${secciones.map((s) => `<li ${s.oculta ? 'hidden' : ''} data-toc="${s.id}"><a href="${enlace({ vista: 'concepto', id: c.id, ruta: ruta.ruta })}" data-ir="${s.id}">${escapar(s.titulo)}</a></li>`).join('')}</ol></aside>
    </div>
    ${pie()}`;
  document.title = `${c.titulo} · ${t('sitio.titulo')}`;
  // «Qué estás viendo» aparece (y entra en el índice) cuando la máquina ha llegado con su texto.
  sitio.querySelector('[data-vision]')!.addEventListener('vision-lista', () => {
    sitio.querySelector<HTMLElement>('[data-toc="vision"]')?.removeAttribute('hidden');
  });
  activarBloques(sitio);
  activarIndice();
  maquinaViva = montarMaquina(sitio.querySelector<HTMLElement>('.vis-hueco')!, c.id, c.familia_id);
}

/* ------------------------------------------------------------------- ruta -- */

function pintarRuta(ruta: RutaActual): void {
  const r = rutaPorId(ruta.id ?? '');
  if (!r) { location.hash = enlace({ vista: 'portada' }); return; }
  ponerPortada(r.nombre, r.descripcion);
  const cs = r.conceptos.map((id) => conceptoPorId(id)).filter((x): x is ConceptoIndice => !!x);
  sitio.innerHTML = `
    <nav class="migas" aria-label="${escapar(t('concepto.migas'))}">
      <a href="${enlace({ vista: 'portada' })}">${ico('atras')}<span>${escapar(t('ruta.volver'))}</span></a></nav>
    <ol class="rejilla orden">${cs.map((c) => tarjeta(c, r.id)).join('')}</ol>
    ${cs[0] ? `<p class="ruta-acc"><a class="btn pri" href="${enlace({ vista: 'concepto', id: cs[0].id, ruta: r.id })}">${escapar(t('ruta.empezar'))}</a></p>` : ''}
    ${pie()}`;
}

/* ------------------------------------------------------------------ reels -- */

function pintarReels(): void {
  if (!REELS.length) { location.hash = enlace({ vista: 'portada' }); return; }
  document.title = `${t('reels.titulo')} · ${t('sitio.titulo')}`;
  ponerPortada(t('reels.titulo'), t('reels.pagina_sub'));
  sitio.innerHTML = `
    <nav class="migas" aria-label="${escapar(t('concepto.migas'))}">
      <a href="${enlace({ vista: 'portada' })}">${ico('atras')}<span>${escapar(t('ruta.volver'))}</span></a></nav>
    ${paginaReels()}
    ${pie()}`;
}

/* ----------------------------------------------------------------- pintar -- */

function pintar(): void {
  const ruta = rutaActual();
  if (!cabeceraEl.firstElementChild) cabeceraEl.innerHTML = cabecera();
  if (ruta.vista !== 'concepto') soltarMaquina();
  // Ningún vídeo sobrevive a un cambio de pantalla.
  soltarReels(sitio);
  if (ruta.vista !== 'portada') desmontarCarrusel();
  if (ruta.vista === 'concepto') void pintarConcepto(ruta);
  else if (ruta.vista === 'ruta') pintarRuta(ruta);
  else if (ruta.vista === 'reels') pintarReels();
  else { document.title = t('sitio.titulo'); pintarPortada(ruta); }
}

/** Al cambiar de tema, el concepto abierto NO se repinta: la máquina lleva su estado y se recolorea sola. */
function alTema(): void {
  cabeceraEl.innerHTML = cabecera();
  const ruta = rutaActual();
  // Los reels tampoco se repintan al cambiar de tema (se cortaría el vídeo): solo cambian de acento.
  sitio.querySelectorAll<HTMLElement>('[data-familia]').forEach((e) => e.style.setProperty('--acento', acentoDe(e.dataset.familia!)));
  if (ruta.vista === 'reels') return;
  if (ruta.vista !== 'concepto') { pintar(); return; }
  const idx = conceptoPorId(ruta.id ?? '');
  const art = sitio.querySelector<HTMLElement>('.concepto');
  if (idx && art) art.style.setProperty('--acento', acentoDe(idx.familia_id));
}

/** La paleta ⌘K llega con import(): no pesa hasta que alguien la abre. */
async function abrirBuscador(): Promise<void> {
  (await import('./app/paleta')).abrirPaleta();
}

/** Los mandos de la cabecera y los del pie (que vive dentro de #app) se resuelven igual. */
const alMando = (e: Event): void => {
  const mando = (e.target as HTMLElement).closest<HTMLElement>('[data-accion]');
  const accion = mando?.dataset.accion;
  if (accion === 'tema') cambiarTema();
  else if (accion === 'buscar') void abrirBuscador();
  else if (accion === 'idioma') cambiarIdioma(mando!.dataset.idioma ?? '');
};
cabeceraEl.addEventListener('click', alMando);
sitio.addEventListener('click', alMando);
addEventListener('keydown', (e) => {
  const escribiendo = (e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); void abrirBuscador(); }
  else if (e.key === '/' && !escribiendo && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); void abrirBuscador(); }
});
alCambiarTema(alTema);
activarReels();

/**
 * Filtrar no devuelve la página arriba: la posición se conserva, salvo que los resultados hayan
 * quedado más arriba (entonces se queda donde empiezan, justo bajo la barra de herramientas).
 * Cambiar de pantalla sí vuelve arriba.
 */
let vistaPrevia = rutaActual().vista;
alCambiarRuta((r) => {
  const y = scrollY;
  pintar();
  if (r.vista === 'portada' && vistaPrevia === 'portada') {
    const herr = sitio.querySelector<HTMLElement>('#herr');
    const secciones = sitio.querySelector<HTMLElement>('#secciones');
    if (herr && secciones) {
      const pegajosa = getComputedStyle(herr).position === 'sticky';
      const tope = secciones.getBoundingClientRect().top + y - cabeceraEl.offsetHeight - (pegajosa ? herr.offsetHeight : 0);
      scrollTo(0, Math.max(0, Math.min(y, tope)));
    }
  } else scrollTo(0, 0);
  vistaPrevia = r.vista;
});
pintar();

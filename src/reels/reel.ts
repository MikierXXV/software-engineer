/**
 * Un reel (port de mentalista). La fachada es un botón con el póster: el `<video>` NO existe hasta
 * que se pulsa, así una página con muchos reels solo descarga imágenes y, como el arranque lo
 * provoca el visitante, puede sonar sin chocar con las políticas de autoplay.
 *
 * Cada reel tiene la versión principal (`a`) y la de juego (`b`), con la misma voz.
 */

import '../estilos/reels.css';
import { reelDeConcepto, type Reel, type VersionReel } from '../app/contenido';
import { con, escapar } from '../app/html';
import { t } from '../app/textos';

export type Variante = 'a' | 'b';

/** Las rutas del manifiesto son relativas a public/; Vite sirve bajo `base`. */
export const publica = (ruta: string): string => `${import.meta.env.BASE_URL}${ruta}`;

const versionDe = (reel: Reel, v: Variante): VersionReel => (v === 'b' && reel.b ? reel.b : reel.a);

export const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';

const segundos = (s: number): string => con(t('reels.segundos'), { s });

const imagen = (v: VersionReel, tamanos: string, perezosa: boolean): string => `
  <img src="${escapar(publica(v.poster))}" srcset="${escapar(publica(v.miniatura))} 360w, ${escapar(publica(v.poster))} 720w"
    sizes="${tamanos}" width="720" height="1280" alt="" decoding="async"${perezosa ? ' loading="lazy"' : ''} />`;

/** Póster grande con ▶, que se sustituye por el vídeo al pulsarlo. */
function fachada(reel: Reel, variante: Variante): string {
  const v = versionDe(reel, variante);
  return `
    <button type="button" class="reel__fachada" data-reel-play="linea" data-reel-id="${escapar(reel.concepto)}" data-variante="${variante}"
      aria-label="${escapar(con(t('reels.abrir'), { titulo: reel.titulo, s: v.duracion }))}">
      ${imagen(v, '17.5rem', true)}
      <span class="reel__play">${PLAY}</span>
      <span class="reel__duracion">${escapar(segundos(v.duracion))}</span>
    </button>`;
}

/** Descripción y transcripción: el reel se entiende sin verlo. */
function detalles(reel: Reel, variante: Variante): string {
  return `
    <details class="reel__detalles">
      <summary>${escapar(t('reels.detalles'))}</summary>
      <p id="reel-desc-${escapar(reel.concepto)}" data-reel-desc>${escapar(versionDe(reel, variante).descripcion)}</p>
      <p class="reel__rotulo">${escapar(t('reels.transcripcion'))}</p>
      <ol class="reel__transcripcion">${reel.transcripcion.map((f) => `<li>${escapar(f)}</li>`).join('')}</ol>
    </details>`;
}

/** El reel de la página Reels: se reproduce en su sitio y se puede cambiar de versión. */
export function reelEnLinea(reel: Reel, enlaceConcepto: { href: string; titulo: string }): string {
  return `
    <figure class="reel" data-reel="${escapar(reel.concepto)}" data-variante="a">
      <div class="reel__pantalla" data-pantalla>${fachada(reel, 'a')}</div>
      <figcaption>
        <h3 class="reel__titulo">${escapar(reel.titulo)}</h3>
        <a class="reel__enlace" href="${enlaceConcepto.href}">${escapar(t('reels.leer'))}<span class="oculto">: ${escapar(enlaceConcepto.titulo)}</span><span aria-hidden="true"> →</span></a>
        ${reel.b ? `<button type="button" class="btn sec reel__cambiar" data-reel-cambiar="${escapar(reel.concepto)}">${escapar(t('reels.version_juego'))}</button>` : ''}
        ${detalles(reel, 'a')}
      </figcaption>
    </figure>`;
}

/** Los botones de la cabecera de un concepto: abren el reel en un diálogo y no empujan la máquina. */
export function botonesReel(reel: Reel): string {
  return `
    <button type="button" class="reel-boton" data-reel-play="dialogo" data-reel-id="${escapar(reel.concepto)}" data-variante="a">
      <span class="reel-boton__poster">${imagen(reel.a, '4.5rem', false)}<span class="reel__play">${PLAY}</span></span>
      <span class="reel-boton__texto"><strong>${escapar(t('reels.ver'))}</strong><span>${escapar(segundos(reel.a.duracion))}</span></span>
    </button>
    ${reel.b ? `<button type="button" class="btn sec reel__cambiar" data-reel-play="dialogo" data-reel-id="${escapar(reel.concepto)}" data-variante="b">${escapar(t('reels.version_juego'))}</button>` : ''}`;
}

function crearVideo(reel: Reel, variante: Variante): HTMLVideoElement {
  const v = versionDe(reel, variante);
  const video = document.createElement('video');
  video.className = 'reel__video';
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.poster = publica(v.poster);
  video.src = publica(v.video);
  video.width = 720;
  video.height = 1280;
  video.setAttribute('aria-label', con(t('reels.etiqueta'), { titulo: reel.titulo }));
  video.setAttribute('aria-describedby', `reel-desc-${reel.concepto}`);
  return video;
}

/** Para un vídeo y corta su descarga antes de quitarlo: uno suelto seguiría sonando. */
function soltarVideo(video: HTMLVideoElement): void {
  video.pause();
  video.removeAttribute('src');
  video.load();
  video.remove();
}

let dialogo: HTMLDialogElement | undefined;

function obtenerDialogo(): HTMLDialogElement {
  if (dialogo) return dialogo;
  const d = document.createElement('dialog');
  d.className = 'reel-dialogo';
  d.setAttribute('aria-labelledby', 'reel-dialogo-titulo');
  d.innerHTML = `
    <div class="reel-dialogo__marco">
      <button type="button" class="reel-dialogo__cerrar" data-cerrar aria-label="${escapar(t('reels.cerrar'))}"><span aria-hidden="true">✕</span></button>
      <div class="reel__pantalla" data-pantalla></div>
      <div class="reel-dialogo__texto">
        <h2 id="reel-dialogo-titulo" class="reel__titulo" data-titulo></h2>
        <div data-pie></div>
      </div>
    </div>`;
  document.body.append(d);
  d.querySelector('[data-cerrar]')!.addEventListener('click', () => d.close());
  // Un clic fuera del marco cae sobre el propio <dialog> (el fondo).
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  // Al cerrar se retira el vídeo: deja de sonar y libera la descarga.
  d.addEventListener('close', () => d.querySelectorAll('video').forEach(soltarVideo));
  dialogo = d;
  return d;
}

function abrirEnDialogo(reel: Reel, variante: Variante): void {
  const d = obtenerDialogo();
  d.querySelectorAll('video').forEach(soltarVideo);
  d.querySelector('[data-titulo]')!.textContent = variante === 'b' ? `${reel.titulo} · ${t('reels.juego')}` : reel.titulo;
  d.querySelector('[data-pie]')!.innerHTML = detalles(reel, variante);
  // En ancho, el texto va junto al vídeo: abierto llena esa columna; en móvil va debajo y se pliega.
  if (matchMedia('(min-width: 720px)').matches) d.querySelector('details')!.open = true;
  const video = crearVideo(reel, variante);
  d.querySelector('[data-pantalla]')!.append(video);
  d.showModal();
  void video.play().catch(() => undefined);
}

/** Cambia de versión en la página Reels: vuelve a la fachada, que es la que descarga. */
function cambiarVersion(boton: HTMLElement, reel: Reel): void {
  const figura = boton.closest<HTMLElement>('.reel')!;
  const nueva: Variante = figura.dataset.variante === 'b' ? 'a' : 'b';
  figura.dataset.variante = nueva;
  const pantalla = figura.querySelector<HTMLElement>('[data-pantalla]')!;
  pantalla.querySelectorAll('video').forEach(soltarVideo);
  pantalla.innerHTML = fachada(reel, nueva);
  figura.querySelector('[data-reel-desc]')!.textContent = versionDe(reel, nueva).descripcion;
  boton.textContent = t(nueva === 'b' ? 'reels.version_principal' : 'reels.version_juego');
}

/** El router lo llama al cambiar de vista. */
export function soltarReels(raiz: HTMLElement): void {
  if (dialogo?.open) dialogo.close();
  raiz.querySelectorAll<HTMLVideoElement>('video.reel__video').forEach(soltarVideo);
}

/** Un único manejador delegado para todas las vistas: se llama una vez al arrancar. */
export function activarReels(): void {
  document.addEventListener('click', (e) => {
    const objetivo = e.target as Element | null;
    const cambio = objetivo?.closest<HTMLElement>('[data-reel-cambiar]');
    if (cambio) {
      const reel = reelDeConcepto(cambio.dataset.reelCambiar!);
      if (reel) cambiarVersion(cambio, reel);
      return;
    }
    const boton = objetivo?.closest<HTMLButtonElement>('[data-reel-play]');
    const reel = boton ? reelDeConcepto(boton.dataset.reelId!) : undefined;
    if (!boton || !reel) return;
    const variante: Variante = boton.dataset.variante === 'b' ? 'b' : 'a';
    if (boton.dataset.reelPlay === 'dialogo') { abrirEnDialogo(reel, variante); return; }
    const video = crearVideo(reel, variante);
    boton.replaceWith(video);
    video.focus();
    void video.play().catch(() => undefined);
  });

  // Solo suena un reel a la vez. `play` no burbujea: se escucha en captura.
  document.addEventListener('play', (e) => {
    document.querySelectorAll<HTMLVideoElement>('video.reel__video').forEach((otro) => {
      if (otro !== e.target) otro.pause();
    });
  }, true);
}

/**
 * Carrusel de reels de la portada (port de mentalista, misma lógica): deslizado nativo con
 * scroll-snap, UN SOLO `<video>` con `src` a la vez, en táctil nada se descarga ni arranca hasta el
 * primer toque, respeta el movimiento reducido y se calla fuera de pantalla. Solo la versión principal.
 */

import '../estilos/reels.css';
import { REELS, conceptoPorId, familiaPorId, type Reel } from '../app/contenido';
import { acentoDe } from '../app/acento';
import { con, escapar } from '../app/html';
import { enlace } from '../app/rutas';
import { t } from '../app/textos';
import { PLAY, publica } from './reel';

const ICONO = {
  sonido: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  mudo: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  anterior: '<path d="m15 5-7 7 7 7"/>',
  siguiente: '<path d="m9 5 7 7-7 7"/>',
};

const svg = (trazo: string): string => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${trazo}</svg>`;

function diapositiva(reel: Reel, indice: number): string {
  const concepto = conceptoPorId(reel.concepto)!;
  const href = enlace({ vista: 'concepto', id: concepto.id });
  const v = reel.a;
  return `
    <article class="slide" data-familia="${escapar(concepto.familia_id)}" style="--acento: ${acentoDe(concepto.familia_id)}"
      data-video="${escapar(publica(v.video))}" role="group" aria-roledescription="${escapar(t('reels.diapositiva'))}"
      aria-label="${escapar(con(t('reels.posicion'), { n: indice + 1, total: REELS.length }))}">
      <div class="marco" data-marco>
        <img src="${escapar(publica(v.poster))}" srcset="${escapar(publica(v.miniatura))} 360w, ${escapar(publica(v.poster))} 720w"
          sizes="17.5rem" width="720" height="1280" alt="" decoding="async" ${indice === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} />
        <video muted playsinline preload="none" width="720" height="1280" aria-label="${escapar(con(t('reels.etiqueta'), { titulo: reel.titulo }))}"></video>
        <button type="button" class="slide__play" data-play aria-label="${escapar(con(t('reels.reproducir'), { titulo: reel.titulo }))}"><span class="reel__play">${PLAY}</span></button>
        <span class="slide__num">${escapar(con(t('reels.segundos'), { s: v.duracion }))}</span>
        <button type="button" class="slide__snd" data-snd aria-pressed="false">
          <span data-snd-ic>${svg(ICONO.mudo)}</span><span data-snd-tx>${escapar(t('reels.activar_sonido'))}</span>
        </button>
        <div class="slide__prog" aria-hidden="true"><i></i></div>
      </div>
      <div class="slide__info">
        <span class="slide__fam"><span class="punto" aria-hidden="true"></span>${escapar(familiaPorId(concepto.familia_id)?.nombre ?? '')}</span>
        <h3><a href="${href}">${escapar(reel.titulo)}</a></h3>
        <a class="reel__enlace" href="${href}">${escapar(t('reels.leer'))}<span class="oculto">: ${escapar(concepto.titulo)}</span><span aria-hidden="true"> →</span></a>
      </div>
    </article>`;
}

function plantilla(): string {
  return `
    <section class="carrusel" aria-roledescription="${escapar(t('reels.carrusel'))}" aria-labelledby="titulo-carrusel">
      <header class="carrusel__cab">
        <div>
          <h2 id="titulo-carrusel">${escapar(t('reels.titulo'))}</h2>
          <p>${escapar(t('reels.sub'))}</p>
        </div>
        <a class="reel__enlace" href="${enlace({ vista: 'reels' })}">${escapar(t('reels.ver_todos'))}<span aria-hidden="true"> →</span></a>
      </header>
      <div class="car">
        <button type="button" class="flecha flecha--p" data-ant aria-label="${escapar(t('reels.anterior'))}">${svg(ICONO.anterior)}</button>
        <button type="button" class="flecha flecha--n" data-sig aria-label="${escapar(t('reels.siguiente'))}">${svg(ICONO.siguiente)}</button>
        <div class="pista" data-pista tabindex="0" role="group" aria-label="${escapar(t('reels.pista'))}">
          ${REELS.map(diapositiva).join('')}
        </div>
      </div>
      <p class="carrusel__cuenta" aria-live="polite" data-cuenta></p>
    </section>`;
}

let limpiar: (() => void) | undefined;

/** Libera vídeos y escuchas; el router recrea el DOM y un vídeo suelto seguiría sonando. */
export function desmontarCarrusel(): void {
  limpiar?.();
  limpiar = undefined;
}

/** Pinta el carrusel dentro de `hueco` (o lo retira). No repinta si ya está: conserva dónde iba. */
export function ponerCarrusel(hueco: HTMLElement, visible: boolean): void {
  const puesto = hueco.firstElementChild !== null;
  if (!visible || !REELS.length) {
    if (puesto) { desmontarCarrusel(); hueco.innerHTML = ''; }
    return;
  }
  if (puesto) return;
  hueco.innerHTML = plantilla();
  activar(hueco.querySelector<HTMLElement>('.carrusel')!);
}

function activar(seccion: HTMLElement): void {
  desmontarCarrusel();
  const pista = seccion.querySelector<HTMLElement>('[data-pista]')!;
  const abort = new AbortController();
  const { signal } = abort;
  const slides = Array.from(pista.children) as HTMLElement[];
  const cuenta = seccion.querySelector<HTMLElement>('[data-cuenta]')!;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  let activa = -1;
  let sonido = false;
  let pausadoPorUsuario = false;
  let visible = true;
  // En pantalla táctil nada se descarga ni arranca hasta el primer toque del visitante.
  let esperaToque = matchMedia('(pointer: coarse)').matches;

  const videoDe = (i: number) => slides[i]?.querySelector<HTMLVideoElement>('video');

  function pintarSonido(i: number): void {
    const s = slides[i];
    const v = videoDe(i);
    if (!s || !v) return;
    const suena = !v.muted;
    const b = s.querySelector<HTMLElement>('[data-snd]')!;
    b.setAttribute('aria-pressed', String(suena));
    b.querySelector('[data-snd-tx]')!.textContent = t(suena ? 'reels.silenciar' : 'reels.activar_sonido');
    b.querySelector('[data-snd-ic]')!.innerHTML = svg(suena ? ICONO.sonido : ICONO.mudo);
  }

  /** Sin autoplay (política del navegador o movimiento reducido) se ve el póster con ▶. */
  const marcarParado = (i: number, parado: boolean): void => { slides[i]?.classList.toggle('parado', parado); };

  function reproducir(i: number): void {
    const v = videoDe(i);
    if (!v) return;
    if (!v.getAttribute('src')) v.src = slides[i]!.dataset.video!;
    v.muted = !sonido;
    const p = v.play();
    marcarParado(i, false);
    p.then(() => pintarSonido(i)).catch(() => {
      // Si ya no es la activa, el rechazo es por haber soltado el vídeo: no hay nada que reintentar.
      if (i !== activa || !v.getAttribute('src')) return;
      if (!v.muted) {
        // Sin gesto previo el navegador no deja sonar: se reintenta en silencio.
        v.muted = true;
        v.play().then(() => pintarSonido(i)).catch(() => marcarParado(i, true));
      } else {
        marcarParado(i, true);
      }
      pintarSonido(i);
    });
  }

  function activarDiapositiva(i: number): void {
    if (i === activa) return;
    activa = i;
    pausadoPorUsuario = false;
    slides.forEach((s, k) => {
      const v = videoDe(k);
      const on = k === i;
      s.classList.toggle('on', on);
      if (!v) return;
      if (on) {
        if (v.getAttribute('src')) v.currentTime = 0;
        if (esperaToque || reducido.matches || document.hidden || !visible) {
          marcarParado(k, true);
          v.muted = !sonido;
        } else {
          reproducir(k);
        }
        pintarSonido(k);
      } else if (v.getAttribute('src')) {
        v.pause();
        v.removeAttribute('src');
        v.load();
        s.classList.remove('parado');
        s.querySelector<HTMLElement>('.slide__prog i')!.style.width = '0';
      }
    });
    cuenta.textContent = con(t('reels.posicion'), { n: i + 1, total: slides.length });
  }

  function irA(i: number): void {
    const s = slides[(i + slides.length) % slides.length]!;
    pista.scrollTo({
      left: s.offsetLeft + s.offsetWidth / 2 - pista.clientWidth / 2,
      behavior: reducido.matches ? 'auto' : 'smooth',
    });
  }

  function masCentrada(): number {
    const medio = pista.scrollLeft + pista.clientWidth / 2;
    let mejor = 0;
    let distancia = Infinity;
    slides.forEach((s, i) => {
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - medio);
      if (d < distancia) { distancia = d; mejor = i; }
    });
    return mejor;
  }

  /** Pausa o reanuda la activa porque el visitante lo pide. */
  function alternar(i: number): void {
    const v = videoDe(i)!;
    if (v.paused) {
      pausadoPorUsuario = false;
      esperaToque = false;
      reproducir(i);
    } else {
      pausadoPorUsuario = true;
      v.pause();
      marcarParado(i, true);
    }
  }

  // Solo se escucha el scroll (pasivo): ningún preventDefault, el gesto táctil es el nativo.
  let temporizador = 0;
  pista.addEventListener('scroll', () => {
    clearTimeout(temporizador);
    temporizador = window.setTimeout(() => activarDiapositiva(masCentrada()), 90);
  }, { passive: true, signal });

  slides.forEach((s, i) => {
    const v = videoDe(i)!;
    const barra = s.querySelector<HTMLElement>('.slide__prog i')!;
    v.addEventListener('timeupdate', () => {
      if (v.duration) barra.style.width = `${(v.currentTime / v.duration) * 100}%`;
    }, { signal });
    v.addEventListener('ended', () => { if (i === activa && !reducido.matches) irA(i + 1); }, { signal });

    s.querySelector('[data-snd]')!.addEventListener('click', (e) => {
      e.stopPropagation();
      sonido = v.muted;
      v.muted = !sonido;
      pintarSonido(i);
    }, { signal });

    s.querySelector('[data-marco]')!.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-snd]')) return;
      if (i !== activa) irA(i);
      else alternar(i);
    }, { signal });
  });

  seccion.querySelector('[data-ant]')!.addEventListener('click', () => irA(activa - 1), { signal });
  seccion.querySelector('[data-sig]')!.addEventListener('click', () => irA(activa + 1), { signal });

  seccion.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); irA(activa - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); irA(activa + 1); }
    // Con el teclado también tiene que poder pararse lo que arranca solo.
    else if (e.key === ' ' && e.target === pista) { e.preventDefault(); alternar(activa); }
  }, { signal });

  function reanudar(): void {
    const v = videoDe(activa);
    if (v && v.paused && !esperaToque && !pausadoPorUsuario && !reducido.matches && visible && !document.hidden) {
      reproducir(activa);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) videoDe(activa)?.pause();
    else reanudar();
  }, { signal });

  // Fuera de pantalla el reel se calla y se para.
  const observador = new IntersectionObserver(([e]) => {
    if (!e) return;
    visible = e.isIntersecting;
    if (!visible) videoDe(activa)?.pause();
    else reanudar();
  }, { threshold: 0.25 });
  observador.observe(seccion);

  limpiar = () => {
    abort.abort();
    observador.disconnect();
    clearTimeout(temporizador);
    activa = -1;
    slides.forEach((_, k) => {
      const v = videoDe(k);
      if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    });
  };

  requestAnimationFrame(() => { if (!signal.aborted) activarDiapositiva(0); });
}

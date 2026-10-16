/**
 * Mecánica «cache-viva»: la nevera y el supermercado.
 *
 * Seis claves. Se toca una para leerla o escribirla y se VE cuánto tarda el viaje: la caché está al lado
 * y la base de datos lejos. La distancia es la protagonista —un acierto es un viaje corto, un fallo uno
 * largo, a velocidad constante—, y lo que no se ve en un diagrama estático son los dos costes de la
 * caché: la copia que caduca (una barra que se agota en cada casilla) y la copia vieja (una casilla
 * discontinua y un contador que sube). El tráfico automático sirve para ver qué pasa con muchas
 * escrituras; los puntos vivos a la vez están acotados.
 *
 * Pieza única: las barras de caducidad por casilla y el tráfico solo tienen sentido en un simulador con
 * políticas. Lo común (guion = acciones, «Tu turno», medidores, viajes) vive en `motor.ts`.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, crearGuion, crearMedidores, crearMotor, destello, escalar, rotularBoton, tocable, Cancelado, type CajaDiseno, type Medidores, type Motor, type PasoGuion, type Punto,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosCacheViva extends ParamsBase {
  rotulos: Record<string, string>;
  claves: number;
  /** Cuánto vive una copia con la política de caducidad, en ms. */
  ttl_ms: number;
  /** Escrituras del tráfico automático al arrancar, en %. */
  escrituras: number;
  /** Cuántos puntos de tráfico puede haber vivos a la vez. */
  max_puntos: number;
  guion: PasoGuion[];
}

type Politica = 'borrar' | 'ttl';
type Toque = 'leer' | 'escribir';
interface Copia { v: number; edad: number }
interface Fila {
  bd: SVGRectElement; bdT: SVGTextElement;
  sl: SVGRectElement; slV: SVGTextElement; slE: SVGTextElement; bar: SVGRectElement;
  g: SVGGElement;
}

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };

export function crearCacheViva(contenedor: HTMLElement, p: ParametrosCacheViva): Visualizacion {
  const TTL = p.ttl_ms;
  const segundos = Math.round(TTL / 1000);
  // `{s}` (el plazo de caducidad) está disponible en todos los rótulos, también en los de los controles.
  const rotulo = lector(p.rotulos);
  const R = (clave: string, vars: Record<string, string | number> = {}): string => rotulo(clave, { s: segundos, ...vars });
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const N = p.claves;
  const narrar = (clave: string, vars: Record<string, string | number> = {}): void => mando?.narrar(R(clave, vars));

  let politica: Politica = 'ttl';
  let toco: Toque = 'leer';
  let pEsc = p.escrituras;
  const nuevo = () => ({
    db: Array<number>(N).fill(1),
    cache: Array<Copia | null>(N).fill(null),
    hits: 0, reads: 0, queries: 0, stale: 0, invitar: true, auto: false,
  });
  let S = nuevo();

  /* --------------------------------------------------------------- marco -- */

  let capaFondo: SVGGElement;
  let capaFija: SVGGElement;
  let capaAnim: SVGGElement;
  let G: ReturnType<typeof geometria>;
  let E: Fila[] = [];
  let vivos = 0;
  /** Cuenta los vaciados: un punto que salió antes de vaciar la caché no la repuebla ni narra después. */
  let vaciados = 0;

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'aciertos', etiqueta: R('ca_m_aciertos'), barra: true },
    { id: 'consultas', etiqueta: R('ca_m_consultas') },
    { id: 'viejas', etiqueta: R('ca_m_viejas') },
  ]);

  function geometria(estrecho: boolean) {
    if (!estrecho) {
      return {
        estrecho, h: 32, yFila: (k: number) => 62 + k * 40,
        tile: { x: 24, w: 84 }, cache: { x: 178, w: 170 }, bd: { x: 556, w: 120 },
        tit: [{ x: 66, clave: 'ca_cliente' }, { x: 263, clave: 'ca_cache' }, { x: 616, clave: 'ca_bd' }] as Array<{ x: number; clave: string; a?: 'start' | 'end' }>,
      };
    }
    return {
      estrecho, h: 36, yFila: (k: number) => 74 + k * 47,
      tile: { x: 8, w: 52 }, cache: { x: 100, w: 118 }, bd: { x: 262, w: 90 },
      tit: [{ x: 8, clave: 'ca_cliente', a: 'start' }, { x: 159, clave: 'ca_cache' }, { x: 352, clave: 'ca_bd', a: 'end' }] as Array<{ x: number; clave: string; a?: 'start' | 'end' }>,
    };
  }

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    G = geometria(e.estrecho);
    capaFondo = nodo('g');
    capaFija = nodo('g');
    capaAnim = nodo('g', { 'pointer-events': 'none' });
    e.g.append(capaFondo, capaFija, capaAnim);
    vivos = 0;
    for (const t of G.tit) texto(capaFondo, t.x, 24, R(t.clave), 'm-txt m-tit', t.a ?? 'middle');
    if (!G.estrecho) {
      texto(capaFondo, 143, 42, R('ca_corto'), 'm-txt m-sec');
      texto(capaFondo, 452, 42, R('ca_largo'), 'm-txt m-sec');
    }
    E = [];
    for (let k = 0; k < N; k++) {
      const y = G.yFila(k);
      const h = G.h;
      // Los dos caminos: cliente→caché (corto) y caché→base (largo).
      capaFondo.append(nodo('line', { x1: G.tile.x + G.tile.w, x2: G.cache.x, y1: y, y2: y, class: 'm-linea m-fino' }));
      capaFondo.append(nodo('line', { x1: G.cache.x + G.cache.w, x2: G.bd.x, y1: y, y2: y, class: 'm-linea m-fino m-disc' }));
      const bd = nodo('rect', { x: G.bd.x, y: y - h / 2, width: G.bd.w, height: h, rx: 8, class: 'm-forma' });
      capaFija.append(bd);
      const bdT = texto(capaFija, G.bd.x + G.bd.w / 2, y + 1, '', 'm-txt m-neg m-mono');
      const sl = nodo('rect', { x: G.cache.x, y: y - h / 2, width: G.cache.w, height: h, rx: 8, class: 'm-forma m-fino' });
      const bar = nodo('rect', { x: G.cache.x + 10, y: y + h / 2 - 8, width: 0, height: 3, rx: 1.5, class: 'm-barra' });
      capaFija.append(sl, bar);
      const slV = texto(capaFija, G.cache.x + 12, y - 3, '', 'm-txt m-neg m-mono', 'start');
      const slE = texto(capaFija, G.cache.x + G.cache.w - 12, y - 3, '', 'm-txt m-sec', 'end');
      // El cliente: lo que se toca.
      const g = nodo('g', { 'data-id': `k${k}` });
      if (k === 0 && S.invitar) g.append(nodo('rect', { x: G.tile.x - 6, y: y - h / 2 - 6, width: G.tile.w + 12, height: h + 12, rx: 12, class: 'm-latir' }));
      g.append(nodo('rect', { x: G.tile.x, y: y - h / 2, width: G.tile.w, height: h, rx: 8, class: 'm-forma m-tinte m-ac' }));
      g.append(nodo('rect', { x: G.tile.x - 3, y: y - h / 2 - 3, width: G.tile.w + 6, height: h + 6, rx: 10, class: 'm-foco' }));
      texto(g, G.tile.x + G.tile.w / 2, y + 1, `K${k + 1}`, 'm-txt m-neg m-mono');
      tocable(g, etiquetaClave(k), () => guion.tocar(() => accion(k)));
      capaFija.append(g);
      E.push({ bd, bdT, sl, slV, slE, bar, g });
    }
    refrescar();
  }

  const etiquetaClave = (k: number): string => R(toco === 'leer' ? 'ca_aria_leer' : 'ca_aria_escribir', { k: k + 1 });
  const etiquetas = (): void => E.forEach((e, k) => e.g.setAttribute('aria-label', etiquetaClave(k)));

  /* --------------------------------------------------------- estado → dibujo -- */

  function pintarBarra(k: number): void {
    const c = S.cache[k];
    const e = E[k];
    if (!e) return;
    if (!c || politica !== 'ttl') { e.bar.setAttribute('width', '0'); return; }
    e.bar.setAttribute('width', String(Math.max(0, (G.cache.w - 20) * (1 - c.edad / TTL))));
  }

  function refrescar(): void {
    E.forEach((e, k) => {
      const c = S.cache[k];
      const v = S.db[k]!;
      e.bdT.textContent = `v${v}`;
      if (!c) {
        e.sl.setAttribute('class', 'm-forma m-fino m-disc m-hueco');
        e.slV.textContent = '';
        e.slE.textContent = R('ca_vacio');
        e.slE.setAttribute('class', 'm-txt m-sec');
        e.bar.setAttribute('width', '0');
        return;
      }
      const viejo = c.v < v;
      e.sl.setAttribute('class', viejo ? 'm-forma m-senal m-disc' : 'm-forma m-tinte m-ac');
      e.slV.textContent = `v${c.v}`;
      e.slE.textContent = R(viejo ? 'ca_viejo' : 'ca_fresco');
      e.slE.setAttribute('class', viejo ? 'm-txt m-neg' : 'm-txt m-ac');
      pintarBarra(k);
    });
    const pct = S.reads ? Math.round((S.hits / S.reads) * 100) : null;
    medidores.poner('aciertos', pct === null ? '—' : `${pct} %`, (pct ?? 0) / 100);
    medidores.poner('consultas', String(S.queries));
    medidores.poner('viejas', String(S.stale), undefined, S.stale > 0);
  }

  /* ------------------------------------------------------------- el tiempo -- */

  function caducar(): boolean {
    let cambio = false;
    S.cache.forEach((c, k) => {
      if (c && politica === 'ttl' && c.edad >= TTL) { S.cache[k] = null; void puf(k); cambio = true; }
    });
    return cambio;
  }
  const reloj = window.setInterval(() => {
    if (politica !== 'ttl') return;
    let hay = false;
    S.cache.forEach((c, k) => { if (c) { c.edad += 100; hay = true; pintarBarra(k); } });
    if (hay && caducar()) refrescar();
  }, 100);

  /** Pasa el tiempo `ms` de golpe (en el guion). */
  async function avanzar(ms: number): Promise<void> {
    const ini = S.cache.map((c) => c?.edad ?? 0);
    await motor.tween(700, (t) => { S.cache.forEach((c, k) => { if (c) { c.edad = ini[k]! + ms * t; pintarBarra(k); } }); });
    caducar();
    refrescar();
  }

  /* ----------------------------------------------------------------- viajes -- */

  const pt = {
    tile: (k: number): Punto => ({ x: G.tile.x + G.tile.w, y: G.yFila(k) }),
    cache: (k: number): Punto => ({ x: G.cache.x, y: G.yFila(k) }),
    cacheFin: (k: number): Punto => ({ x: G.cache.x + G.cache.w, y: G.yFila(k) }),
    bd: (k: number): Punto => ({ x: G.bd.x, y: G.yFila(k) }),
  };
  /** Un punto que viaja. Hay un máximo de vivos: si no cabe, no se crea (lo comprueba el tráfico). */
  function punto(clase: string): SVGGElement {
    const g = nodo('g');
    g.append(nodo('circle', { r: 7, class: clase }));
    capaAnim.append(g);
    vivos++;
    return g;
  }
  const quitar = (g: SVGGElement): void => { g.remove(); vivos = Math.max(0, vivos - 1); };
  const viaja = (g: SVGGElement, pts: Punto[], velocidad = 0.55): Promise<void> => motor.viajar(g, pts, velocidad / scaleOf());
  /** Píxeles de pantalla por unidad de diseño, para que la velocidad sea la misma en cualquier ancho. */
  const scaleOf = (): number => marco.W() / (G.estrecho ? ESTRECHA.ancho : ANCHA.ancho);

  async function puf(k: number): Promise<void> {
    const c = nodo('circle', { cx: G.cache.x + G.cache.w / 2, cy: G.yFila(k), r: 8, class: 'm-onda' });
    capaAnim.append(c);
    try { await motor.tween(450, (t) => { c.setAttribute('r', String(8 + t * 22)); c.setAttribute('opacity', String(1 - t)); }); } finally { c.remove(); }
  }

  /* ------------------------------------------------------------ operaciones -- */

  async function leer(k: number): Promise<void> {
    const gen = vaciados;
    const vigente = (): void => { if (gen !== vaciados) throw new Cancelado(); };
    S.reads++;
    S.invitar = false;
    capaFija.querySelectorAll('.m-latir').forEach((x) => x.remove());
    const d = punto('m-punto');
    try {
      await viaja(d, [pt.tile(k), pt.cache(k)]);
      vigente();
      const c = S.cache[k];
      const circulo = d.firstElementChild!;
      if (c) {
        S.hits++;
        const viejo = c.v < S.db[k]!;
        if (viejo) { S.stale++; circulo.setAttribute('class', 'm-punto m-senal'); }
        destello(E[k]!.sl, 'm-rebote');
        refrescar();
        await viaja(d, [pt.cache(k), pt.tile(k)]);
        vigente();
        if (viejo) narrar('ca_acierto_viejo', { k: k + 1, c: c.v, b: S.db[k]!, hasta: politica === 'ttl' ? R('ca_hasta_caducar') : '' });
        else narrar('ca_acierto', { k: k + 1 });
      } else {
        circulo.setAttribute('class', 'm-punto m-neutro');
        narrar('ca_fallo', { k: k + 1 });
        await viaja(d, [pt.cache(k), pt.cacheFin(k), pt.bd(k)]);
        vigente();
        S.queries++;
        destello(E[k]!.bd, 'm-rebote');
        refrescar();
        await viaja(d, [pt.bd(k), pt.cacheFin(k)]);
        vigente();
        S.cache[k] = { v: S.db[k]!, edad: 0 };
        circulo.setAttribute('class', 'm-punto');
        refrescar();
        destello(E[k]!.sl, 'm-rebote');
        await viaja(d, [pt.cacheFin(k), pt.cache(k), pt.tile(k)]);
        vigente();
        narrar('ca_relleno', { k: k + 1, b: S.db[k]! });
      }
    } finally {
      quitar(d);
    }
  }

  async function escribir(k: number): Promise<void> {
    const gen = vaciados;
    S.invitar = false;
    capaFija.querySelectorAll('.m-latir').forEach((x) => x.remove());
    const d = punto('m-punto m-senal');
    const borrar = politica === 'borrar';
    let aviso: SVGGElement | null = null;
    if (borrar) {
      // El código que escribe avisa a la caché: un mensaje más corto que le llega antes que a la base.
      aviso = punto('m-punto');
      const a = aviso;
      void viaja(a, [pt.tile(k), pt.cache(k)], 0.4).then(() => {
        quitar(a);
        if (S.cache[k]) { S.cache[k] = null; void puf(k); refrescar(); }
      }).catch(() => quitar(a));
    }
    try {
      await viaja(d, [pt.tile(k), pt.cache(k), pt.cacheFin(k), pt.bd(k)]);
      S.db[k]!++;
      destello(E[k]!.bd, 'm-rebote');
      refrescar();
      if (gen !== vaciados) return;
      narrar(borrar ? 'ca_escribe_borra' : 'ca_escribe_ttl', { k: k + 1, b: S.db[k]! });
    } finally {
      quitar(d);
    }
  }

  const accion = (k: number): Promise<void> => (toco === 'leer' ? leer(k) : escribir(k));

  /* -------------------------------------------------------------- el tráfico -- */

  let temporizador = 0;
  let cuenta = { l: 0, e: 0 };
  let ultimoResumen = 0;

  function trafico(on: boolean): void {
    S.auto = on;
    const b = mando?.boton('trafico');
    b?.setAttribute('aria-pressed', String(on));
    rotularBoton(b, R(on ? 'ca_btn_parar' : 'ca_btn_trafico'), on ? 'pausa' : 'play');
    clearInterval(temporizador);
    if (!on) return;
    cuenta = { l: 0, e: 0 };
    ultimoResumen = Date.now();
    temporizador = window.setInterval(() => {
      // Con demasiados puntos vivos se espera: el DOM no puede crecer sin límite.
      if (vivos >= p.max_puntos) return;
      const k = Math.floor(Math.random() * N);
      if (Math.random() * 100 < pEsc) { cuenta.e++; void motor.ejecutar(() => escribir(k)); }
      else { cuenta.l++; void motor.ejecutar(() => leer(k)); }
      if (Date.now() - ultimoResumen > 2400) {
        const pct = S.reads ? Math.round((S.hits / S.reads) * 100) : 0;
        narrar('ca_trafico', { l: cuenta.l, e: cuenta.e, p: pct, q: S.queries, st: S.stale });
        ultimoResumen = Date.now();
      }
    }, 650);
  }

  /* -------------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    trafico(false);
    S = nuevo();
    if (marco.W()) { marco.capa.replaceChildren(); dibujar(); }
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: p.guion,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar('ca_intro'); },
      leer: async (k) => leer(Number(k)),
      escribir: async (k) => escribir(Number(k)),
      esperar: async () => {
        narrar('ca_tiempo');
        await avanzar(TTL);
        narrar(politica === 'borrar' ? 'ca_tiempo_borrar' : 'ca_tiempo_ttl');
      },
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'politica', etiqueta: R('ca_ctl_politica'), valor: politica, reinicia: false,
      opciones: [{ id: 'borrar', etiqueta: R('ca_op_borrar') }, { id: 'ttl', etiqueta: R('ca_op_ttl') }],
      alCambiar(v) {
        politica = v as Politica;
        S.cache.forEach((c) => { if (c) c.edad = 0; });
        refrescar();
        narrar(politica === 'borrar' ? 'ca_politica_borrar' : 'ca_politica_ttl');
      },
    },
    {
      tipo: 'opciones', id: 'toco', etiqueta: R('ca_ctl_toco'), valor: toco, reinicia: false,
      opciones: [{ id: 'leer', etiqueta: R('ca_op_leer') }, { id: 'escribir', etiqueta: R('ca_op_escribir') }],
      alCambiar(v) { toco = v as Toque; etiquetas(); },
    },
    {
      tipo: 'deslizador', id: 'esc', etiqueta: R('ca_ctl_esc'), min: 0, max: 90, paso: 10, valor: pEsc,
      formato: (v) => `${v} %`,
      alCambiar(v) { pEsc = v; },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 3000,
    acciones: [
      { id: 'trafico', etiqueta: R('ca_btn_trafico'), icono: 'play', alPulsar: () => guion.tocar(() => trafico(!S.auto), { turno: false }) },
      {
        id: 'vaciar', etiqueta: R('ca_btn_vaciar'), icono: 'reiniciar',
        alPulsar: () => guion.tocar(() => {
          vaciados++;
          S.cache.forEach((c, k) => { if (c) void puf(k); });
          S.cache = Array<Copia | null>(N).fill(null);
          refrescar();
          narrar('ca_vaciada');
        }),
      },
    ],
  });
  mando.boton('trafico')?.setAttribute('aria-pressed', 'false');

  cerrarPieza(contenedor, p);
  dibujar();

  return {
    destruir(): void {
      clearInterval(reloj);
      clearInterval(temporizador);
      motor.destruir();
      medidores.destruir();
      marco.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}

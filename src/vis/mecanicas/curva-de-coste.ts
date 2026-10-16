/**
 * Mecánica «curva-de-coste»: curvas de crecimiento y un deslizador que las lee.
 *
 *  - `modo: "notacion"`: las familias O(1) … O(n²) frente al tamaño n, y una función f acotada por
 *    c·n: con la constante adecuada, f queda por debajo desde un punto x₀.
 *  - `modo: "exponencial"`: polinómico frente a exponencial, en escala logarítmica, con el tiempo que
 *    costaría a un ritmo de operaciones por segundo.
 *  - `modo: "cumpleanos"`: probabilidad de que dos elementos choquen al repartir n entre N casillas.
 *
 * Solo hay tres roles de color: las curvas son neutras, la que se lee es la acento y la marca de
 * lectura es la señal. Cada curva lleva su rótulo directo al final, no una leyenda de colores.
 */

import { crearMando, type Control } from '../controles';
import type { Visualizacion } from '../lenguaje';
import { nodo } from '../lenguaje';
import { cerrarPieza, crearMarco, lector, texto, linea, circulo, ancho, PX_SUB, type ParamsBase } from './marco';

export interface ParametrosCurva extends ParamsBase {
  modo: 'notacion' | 'exponencial' | 'cumpleanos';
  rotulos: Record<string, string>;
  /** cumpleanos: tamaños del espacio de casillas (365, 65536…) con su rótulo. */
  espacios?: Array<{ id: string; etiqueta: string; valor: number }>;
  /** exponencial: ritmos en operaciones por segundo. */
  ritmos?: Array<{ id: string; etiqueta: string; valor: number }>;
}

type Rol = 'neutro' | 'acento' | 'senal';
interface Serie { id: string; etiqueta: string; f(x: number): number; rol: Rol; punteada?: boolean }
interface Escena {
  series: Serie[];
  xMax: number;
  yMax: number;
  yLog: boolean;
  /** Marcas verticales (x, rótulo). La primera lleva los puntos de lectura. */
  marcaX?: number;
  vertical?: Array<{ x: number; etiqueta: string }>;
  horizontal?: Array<{ y: number; etiqueta: string }>;
  ticksX: number[];
  ticksY: Array<{ y: number; etiqueta: string }>;
  lectura: string;
}

const sup = (n: number): string => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!).replace('-', '⁻');
const lang = (): string => document.documentElement.lang || 'es';
const num = (v: number, dec = 0): string => v.toLocaleString(lang(), { maximumFractionDigits: dec });
function grande(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (v < 1e9) return num(v, v < 10 ? 2 : 0);
  const e = Math.floor(Math.log10(v));
  const m = v / 10 ** e;
  return `${num(m, 1)}·10${sup(e)}`;
}
const fact = (n: number): number => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };

function pCumple(n: number, N: number): number {
  if (n <= 1) return 0;
  if (n > N) return 1;
  if (n <= 1000) { let q = 1; for (let i = 0; i < n; i++) q *= (N - i) / N; return 1 - q; }
  return 1 - Math.exp(-(n * (n - 1)) / (2 * N));
}

export function crearCurvaDeCoste(contenedor: HTMLElement, p: ParametrosCurva): Visualizacion {
  const R = lector(p.rotulos);
  const estado = { n: 20, c: 3, espacio: p.espacios?.[0]?.id ?? '', ritmo: p.ritmos?.[0]?.id ?? '', s: 40 };
  if (p.modo === 'exponencial') estado.n = 30;
  let escena: Escena;

  /* ----------------------------------------------------------- escenas -- */
  function construir(): Escena {
    if (p.modo === 'notacion') {
      const f = (x: number): number => 2 * x + 30;
      const c = estado.c;
      const x0 = c > 2 ? 30 / (c - 2) : null;
      const n = estado.n;
      const lectura =
        R('lec_valores', { n, uno: 1, log: num(Math.log2(Math.max(1, n)), 1), lin: n, nlog: num(n * Math.log2(Math.max(1, n)), 0), cuad: n * n }) + ' ' +
        (x0 === null ? R('lec_cota_nunca', { c }) : R('lec_cota', { c, x0: num(x0, 0) }));
      return {
        series: [
          { id: 'cuad', etiqueta: R('s_cuad'), f: (x) => x * x, rol: 'neutro' },
          { id: 'nlog', etiqueta: R('s_nlog'), f: (x) => x * Math.log2(Math.max(1, x)), rol: 'neutro' },
          { id: 'lin', etiqueta: R('s_lin'), f: (x) => x, rol: 'neutro' },
          { id: 'log', etiqueta: R('s_log'), f: (x) => Math.log2(Math.max(1, x)), rol: 'neutro' },
          { id: 'uno', etiqueta: R('s_uno'), f: () => 1, rol: 'neutro' },
          { id: 'f', etiqueta: R('s_f'), f, rol: 'senal', punteada: true },
          { id: 'cota', etiqueta: R('s_cota', { c }), f: (x) => c * x, rol: 'acento' },
        ],
        xMax: 50, yMax: 150, yLog: false, marcaX: n,
        vertical: x0 !== null && x0 <= 50 ? [{ x: x0, etiqueta: R('x0', { x0: num(x0, 0) }) }] : [],
        ticksX: [0, 10, 20, 30, 40, 50],
        ticksY: [0, 50, 100, 150].map((y) => ({ y, etiqueta: String(y) })),
        lectura,
      };
    }
    if (p.modo === 'exponencial') {
      const n = estado.n;
      const ritmo = p.ritmos?.find((r) => r.id === estado.ritmo)?.valor ?? 1e9;
      const ops = (f: number): string => R('lec_item', { ops: grande(f), t: tiempo(f / ritmo) });
      const lectura = R('lec_exp', { n, cuad: ops(n ** 2), cub: ops(n ** 3), exp: ops(2 ** n), fact: ops(fact(n)) });
      return {
        series: [
          { id: 'fact', etiqueta: R('s_fact'), f: (x) => fact(Math.floor(x)), rol: 'neutro' },
          { id: 'exp', etiqueta: R('s_exp'), f: (x) => 2 ** x, rol: 'acento' },
          { id: 'cub', etiqueta: R('s_cub'), f: (x) => x ** 3, rol: 'neutro' },
          { id: 'cuad', etiqueta: R('s_cuad'), f: (x) => x ** 2, rol: 'neutro' },
        ],
        xMax: 60, yMax: 1e30, yLog: true, marcaX: n,
        ticksX: [0, 10, 20, 30, 40, 50, 60],
        ticksY: [0, 10, 20, 30].map((e) => ({ y: 10 ** e, etiqueta: e === 0 ? '1' : `10${sup(e)}` })),
        lectura,
      };
    }
    // cumpleaños
    const N = p.espacios?.find((e) => e.id === estado.espacio)?.valor ?? 365;
    let n50 = 1;
    let q = 1;
    while (n50 < 5e6) { q *= (N - (n50 - 1)) / N; if (1 - q >= 0.5) break; n50++; }
    const xMax = Math.max(10, Math.ceil(n50 * 2.6));
    const n = Math.max(1, Math.round((xMax * estado.s) / 200));
    const pr = pCumple(n, N);
    const pct = num(pr * 100, pr < 0.1 || pr > 0.9 ? 1 : 0);
    const marcas = (marco.estrecho() ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((f) => Math.round(xMax * f));
    return {
      series: [{ id: 'p', etiqueta: R('s_prob'), f: (x) => pCumple(Math.round(x), N), rol: 'acento' }],
      xMax, yMax: 1, yLog: false, marcaX: n,
      vertical: [{ x: n50, etiqueta: R('n50', { n: num(n50) }) }],
      horizontal: [{ y: 0.5, etiqueta: '50 %' }],
      ticksX: marcas,
      ticksY: [0, 0.5, 1].map((y) => ({ y, etiqueta: `${Math.round(y * 100)} %` })),
      lectura: R('lec_cumple', { n: num(n), N: num(N), p: pct, n50: num(n50) }),
    };
  }

  function tiempo(s: number): string {
    if (s < 1e-3) return R('t_instante');
    if (s < 1) return R('t_ms', { v: num(s * 1000, 0) });
    if (s < 60) return R('t_s', { v: num(s, s < 10 ? 1 : 0) });
    if (s < 3600) return R('t_min', { v: num(s / 60, 0) });
    if (s < 86400) return R('t_h', { v: num(s / 3600, 0) });
    if (s < 86400 * 365) return R('t_d', { v: num(s / 86400, 0) });
    const anios = s / (86400 * 365);
    if (anios < 1.38e10) return R('t_a', { v: grande(anios) });
    return R('t_universo', { v: grande(anios / 1.38e10) });
  }

  /* ------------------------------------------------------------ dibujo -- */
  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => (est ? 340 : Math.min(380, Math.max(300, Math.round(a * 0.42)))),
    dibujar: () => dibujar(),
  });

  function dibujar(): void {
    if (!marco.W()) return;
    escena = construir();
    const e = escena;
    const g = marco.capa;
    g.replaceChildren();
    const W = marco.W();
    const H = marco.H();
    const maxEt = Math.max(...e.series.map((s) => ancho(s.etiqueta, PX_SUB, 600)));
    const izq = 46;
    const der = Math.min(W * 0.32, Math.ceil(maxEt) + 14);
    const arriba = 22;
    const abajo = 40;
    const pw = W - izq - der;
    const ph = H - arriba - abajo;
    const X = (x: number): number => izq + (x / e.xMax) * pw;
    const lg = Math.log10(e.yMax);
    const Y = (y: number): number => {
      const v = e.yLog ? Math.log10(Math.max(1, y)) / lg : y / e.yMax;
      return arriba + ph - Math.min(1, Math.max(0, v)) * ph;
    };

    // ejes y rejilla
    for (const ty of e.ticksY) {
      linea(g, izq, Y(ty.y), izq + pw, Y(ty.y), 'mq-rejilla');
      texto(g, izq - 6, Y(ty.y), ty.etiqueta, 'd-sub', 'end');
    }
    for (const tx of e.ticksX) texto(g, X(tx), arriba + ph + 14, num(tx), 'd-sub', 'middle');
    linea(g, izq, arriba + ph, izq + pw, arriba + ph, 'd-enlace');
    linea(g, izq, arriba, izq, arriba + ph, 'd-enlace');
    texto(g, izq + pw / 2, H - 9, R('eje_x'), 'd-sub', 'middle');
    texto(g, izq, 8, R('eje_y'), 'd-sub', 'start');

    // región donde f queda bajo c·n
    for (const v of e.vertical ?? []) {
      linea(g, X(v.x), arriba, X(v.x), arriba + ph, 'mq-vertical');
      const dentro = X(v.x) + 6 + ancho(v.etiqueta, PX_SUB) < izq + pw;
      texto(g, dentro ? X(v.x) + 5 : X(v.x) - 5, arriba + 26, v.etiqueta, 'd-sub d-halo', dentro ? 'start' : 'end');
    }
    for (const h of e.horizontal ?? []) linea(g, izq, Y(h.y), izq + pw, Y(h.y), 'mq-vertical');

    // curvas
    const etiquetas: Array<{ y: number; txt: string; rol: Rol }> = [];
    for (const s of e.series) {
      const pts: string[] = [];
      let ultimo = Y(0);
      const pasos = 160;
      for (let k = 0; k <= pasos; k++) {
        const x = (k / pasos) * e.xMax;
        const v = s.f(x);
        const clavado = v > e.yMax;
        const yy = Y(clavado ? e.yMax : v);
        pts.push(`${k === 0 ? 'M' : 'L'}${X(x).toFixed(1)},${yy.toFixed(1)}`);
        ultimo = yy;
        if (clavado) break;
      }
      const ruta = nodo('path', { d: pts.join(' '), class: `mq-curva mq-${s.rol}${s.punteada ? ' mq-punteada' : ''}`, fill: 'none' });
      g.append(ruta);
      etiquetas.push({ y: ultimo, txt: s.etiqueta, rol: s.rol });
    }
    // rótulos directos al final de cada curva, separados lo justo para no pisarse
    etiquetas.sort((a, b) => a.y - b.y);
    const tope = arriba + ph - 8;
    const ys = etiquetas.map((et) => Math.min(et.y, tope));
    for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k]!, ys[k - 1]! + 16);
    for (let k = ys.length - 1; k >= 0; k--) ys[k] = Math.min(ys[k]!, k === ys.length - 1 ? tope : ys[k + 1]! - 16);
    etiquetas.forEach((et, k) => texto(g, izq + pw + 6, ys[k]!, et.txt, `d-sub${et.rol === 'neutro' ? '' : ' d-cab'}`, 'start'));

    // lectura: punto sobre cada curva visible en la marca del deslizador
    if (e.marcaX != null) {
      linea(g, X(e.marcaX), arriba, X(e.marcaX), arriba + ph, 'mq-lectura');
      for (const s of e.series) {
        const v = s.f(e.marcaX);
        if (v <= e.yMax) circulo(g, X(e.marcaX), Y(v), 4, `mq-punto mq-${s.rol}`);
      }
    }
    mando?.anunciar(e.lectura);
  }

  /* --------------------------------------------------------- controles -- */
  const controles: Control[] = [];
  const refrescar = (): void => dibujar();
  if (p.modo === 'notacion') {
    controles.push(
      { tipo: 'deslizador', id: 'n', etiqueta: R('ctl_n'), min: 1, max: 50, valor: estado.n, alCambiar(v) { estado.n = v; refrescar(); } },
      { tipo: 'deslizador', id: 'c', etiqueta: R('ctl_c'), min: 1, max: 6, paso: 0.5, valor: estado.c, formato: (v) => num(v, 1), alCambiar(v) { estado.c = v; refrescar(); } },
    );
  } else if (p.modo === 'exponencial') {
    controles.push(
      { tipo: 'deslizador', id: 'n', etiqueta: R('ctl_n'), min: 5, max: 60, valor: estado.n, alCambiar(v) { estado.n = v; refrescar(); } },
      {
        tipo: 'opciones', id: 'ritmo', etiqueta: R('ctl_ritmo'),
        opciones: (p.ritmos ?? []).map((r) => ({ id: r.id, etiqueta: r.etiqueta })), valor: estado.ritmo,
        alCambiar(v) { estado.ritmo = v; refrescar(); },
      },
    );
  } else {
    controles.push(
      {
        tipo: 'opciones', id: 'espacio', etiqueta: R('ctl_espacio'),
        opciones: (p.espacios ?? []).map((r) => ({ id: r.id, etiqueta: r.etiqueta })), valor: estado.espacio,
        alCambiar(v) { estado.espacio = v; refrescar(); },
      },
      { tipo: 'deslizador', id: 's', etiqueta: R('ctl_n'), min: 1, max: 200, valor: estado.s, formato: () => '', alCambiar(v) { estado.s = v; refrescar(); } },
    );
  }

  const mando = crearMando(contenedor, { total: () => 0, ir: () => undefined, texto: () => '', controles });
  dibujar();
  cerrarPieza(contenedor, p);

  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

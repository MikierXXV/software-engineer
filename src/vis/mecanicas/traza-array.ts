/**
 * Mecánica «traza-array»: punteros y comparaciones sobre una fila de números.
 *
 *  - `tarea: "busqueda"`: carrera de la búsqueda binaria contra la lineal, con su contador de
 *    comparaciones. El visitante elige el objetivo y si la fila está ordenada.
 *  - `tarea: "ordenacion"`: quicksort (con dos pivotes posibles) y merge sort sobre barras, con el
 *    número de comparaciones y la memoria auxiliar. Una partición o una fusión por paso.
 *
 * Los pasos se calculan simulando el algoritmo de verdad; la ficha solo aporta los datos de entrada
 * y los rótulos. Lo descartado se atenúa en la FORMA, nunca en el rótulo (ver ATENUADO).
 */

import { crearMando, type Control } from '../controles';
import type { Visualizacion } from '../lenguaje';
import {
  caja, cerrarPieza, crearMarco, lector, texto, linea,
  type ParamsBase,
} from './marco';

interface OpcionDato { id: string; etiqueta: string }

export interface ParametrosTraza extends ParamsBase {
  tarea: 'busqueda' | 'ordenacion';
  rotulos: Record<string, string>;
  /** busqueda */
  ordenada?: number[];
  desordenada?: number[];
  objetivos?: Array<OpcionDato & { valor: number }>;
  /** ordenacion */
  entradas?: Array<OpcionDato & { valores: number[] }>;
  algoritmos?: Array<OpcionDato & { tipo: 'quick' | 'merge'; pivote?: 'ultimo' | 'mediana' }>;
}

/* ---------------------------------------------------------------- búsqueda -- */

interface FBin { lo: number; hi: number; mid: number; res: 'menor' | 'mayor' | 'hallado' | 'ausente'; comps: number }
interface FLin { i: number; res: 'mira' | 'hallado' | 'ausente'; comps: number }

function trazaBinaria(a: number[], x: number): FBin[] {
  const out: FBin[] = [];
  let lo = 0;
  let hi = a.length - 1;
  let comps = 0;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    comps++;
    const v = a[mid]!;
    if (v === x) { out.push({ lo, hi, mid, res: 'hallado', comps }); return out; }
    out.push({ lo, hi, mid, res: v < x ? 'menor' : 'mayor', comps });
    if (v < x) lo = mid + 1; else hi = mid - 1;
  }
  out.push({ lo, hi, mid: -1, res: 'ausente', comps });
  return out;
}

function trazaLineal(a: number[], x: number): FLin[] {
  const out: FLin[] = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] === x) { out.push({ i, res: 'hallado', comps: i + 1 }); return out; }
    out.push({ i, res: 'mira', comps: i + 1 });
  }
  out.push({ i: -1, res: 'ausente', comps: a.length });
  return out;
}

function crearBusqueda(contenedor: HTMLElement, p: ParametrosTraza): Visualizacion {
  const R = lector(p.rotulos);
  const ordenada = p.ordenada ?? [];
  const desordenada = p.desordenada ?? ordenada;
  const objetivos = p.objetivos ?? [];
  let objetivo = objetivos[0]!;
  let fila: 'ordenada' | 'desordenada' = 'ordenada';
  let datos = ordenada;
  let bin: FBin[] = [];
  let lin: FLin[] = [];
  let indice = 0;

  function recalcular(): void {
    datos = fila === 'ordenada' ? ordenada : desordenada;
    bin = trazaBinaria(datos, objetivo.valor);
    lin = trazaLineal(datos, objetivo.valor);
  }
  recalcular();

  const marco = crearMarco(contenedor, p, {
    altoPara: () => 240,
    dibujar: () => dibujar(indice),
  });

  function dibujar(i: number): void {
    indice = i;
    if (!marco.W()) return;
    const g = marco.capa;
    g.replaceChildren();
    const W = marco.W();
    const n = datos.length;
    const m = 8;
    const cw = Math.min(46, (W - 2 * m) / n);
    const x0 = (W - cw * n) / 2;
    const fb = bin[Math.min(i, bin.length - 1)]!;
    const fl = lin[Math.min(i, lin.length - 1)]!;
    const encontradaLin = lin[lin.length - 1]!.res === 'hallado';

    const bloque = (y: number, titulo: string): number => {
      texto(g, x0, y + 9, titulo, 'd-rotulo', 'start');
      return y + 22 + 16; // fila de «medio» por encima de las celdas
    };

    // ---- binaria ----
    let yc = bloque(8, R('fila_bin', { n: fb.comps }));
    for (let k = 0; k < n; k++) {
      const dentro = fb.res === 'ausente' ? false : k >= fb.lo && k <= fb.hi;
      let clase = 'forma';
      if (fb.res === 'hallado' && k === fb.mid) clase += ' mq-ok';
      else if (k === fb.mid) clase += ' mq-on';
      else if (!dentro) clase += ' mq-dim';
      caja(g, x0 + k * cw + 1, yc, cw - 2, 34, clase, 5);
      texto(g, x0 + k * cw + cw / 2, yc + 17, String(datos[k]), cw < 30 ? 'd-sub d-cab' : 'd-rotulo');
      texto(g, x0 + k * cw + cw / 2, yc + 34 + 11, String(k), 'd-sub');
    }
    if (fb.mid >= 0) texto(g, x0 + fb.mid * cw + cw / 2, yc - 9, R('marca_medio'), 'd-sub d-cab');
    if (fb.res !== 'ausente') {
      if (fb.lo === fb.hi) texto(g, x0 + fb.lo * cw + cw / 2, yc + 34 + 27, R('marca_izq_der'), 'd-sub');
      else {
        texto(g, x0 + fb.lo * cw + cw / 2, yc + 34 + 27, R('marca_izq'), 'd-sub');
        texto(g, x0 + fb.hi * cw + cw / 2, yc + 34 + 27, R('marca_der'), 'd-sub');
      }
    }

    // ---- lineal ----
    yc = bloque(yc + 34 + 27 + 14, R('fila_lin', { n: fl.comps }));
    for (let k = 0; k < n; k++) {
      let clase = 'forma';
      if (fl.res === 'hallado' && k === fl.i) clase += ' mq-ok';
      else if (fl.res === 'mira' && k === fl.i) clase += ' mq-on';
      else if (fl.i === -1 || k < fl.i) clase += ' mq-visto';
      caja(g, x0 + k * cw + 1, yc, cw - 2, 34, clase, 5);
      texto(g, x0 + k * cw + cw / 2, yc + 17, String(datos[k]), cw < 30 ? 'd-sub d-cab' : 'd-rotulo');
      texto(g, x0 + k * cw + cw / 2, yc + 34 + 11, String(k), 'd-sub');
    }
    void encontradaLin;
  }

  function narracion(i: number): string {
    const fb = bin[Math.min(i, bin.length - 1)]!;
    const fl = lin[Math.min(i, lin.length - 1)]!;
    const x = objetivo.valor;
    const v = fb.mid >= 0 ? datos[fb.mid]! : 0;
    let b: string;
    if (fb.res === 'menor') b = R('bin_menor', { mid: fb.mid, v, x });
    else if (fb.res === 'mayor') b = R('bin_mayor', { mid: fb.mid, v, x });
    else if (fb.res === 'hallado') b = R('bin_hallado', { mid: fb.mid, x, n: fb.comps });
    else {
      b = R('bin_ausente', { x, n: fb.comps });
      const real = datos.indexOf(x);
      if (real >= 0) b += ' ' + R('bin_falla', { x, pos: real });
    }
    let l: string;
    if (fl.res === 'mira') l = R('lin_mira', { i: fl.i, v: datos[fl.i]! });
    else if (fl.res === 'hallado') l = R('lin_hallado', { i: fl.i, n: fl.comps });
    else l = R('lin_ausente', { n: fl.comps });
    return `${b} ${l}`;
  }

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'objetivo', etiqueta: R('ctl_objetivo'),
      opciones: objetivos.map((o) => ({ id: o.id, etiqueta: o.etiqueta })), valor: objetivo.id,
      alCambiar(v) { objetivo = objetivos.find((o) => o.id === v)!; recalcular(); mando.ir(0); mando.refrescar(); },
    },
    {
      tipo: 'opciones', id: 'fila', etiqueta: R('ctl_fila'),
      opciones: [{ id: 'ordenada', etiqueta: R('fila_ordenada') }, { id: 'desordenada', etiqueta: R('fila_desordenada') }],
      valor: fila,
      alCambiar(v) { fila = v as typeof fila; recalcular(); mando.ir(0); mando.refrescar(); },
    },
  ];
  const mando = crearMando(contenedor, {
    total: () => Math.max(bin.length, lin.length),
    ir: dibujar,
    texto: narracion,
    controles,
    intervalo: 1500,
  });
  cerrarPieza(contenedor, p);
  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

/* --------------------------------------------------------------- ordenación -- */

interface FOrd {
  arr: number[];
  /** Rango activo [lo, hi] (o null). */
  rango: [number, number] | null;
  pivote: number;
  /** Posiciones ya definitivas (quicksort) o dentro de una tanda ya ordenada (merge). */
  fijos: Set<number>;
  comps: number;
  aux: number;
  clave: string;
  vars: Record<string, string | number>;
}

function quicksort(entrada: number[], pivote: 'ultimo' | 'mediana'): FOrd[] {
  const a = entrada.slice();
  const out: FOrd[] = [];
  const fijos = new Set<number>();
  let comps = 0;
  const foto = (rango: [number, number] | null, piv: number, clave: string, vars: FOrd['vars']): void => {
    out.push({ arr: a.slice(), rango, pivote: piv, fijos: new Set(fijos), comps, aux: 0, clave, vars });
  };
  foto(null, -1, 'q_inicio', { n: a.length });
  const sort = (lo: number, hi: number): void => {
    if (lo > hi) return;
    if (lo === hi) { fijos.add(lo); foto([lo, hi], lo, 'q_solo', { pos: lo, v: a[lo]! }); return; }
    if (pivote === 'mediana') {
      const mid = Math.floor((lo + hi) / 2);
      const c = [lo, mid, hi].sort((x, y) => a[x]! - a[y]!)[1]!;
      [a[c], a[hi]] = [a[hi]!, a[c]!];
    }
    const p = a[hi]!;
    foto([lo, hi], hi, 'q_elige', { lo, hi, p });
    let i = lo;
    for (let j = lo; j < hi; j++) {
      comps++;
      if (a[j]! < p) { [a[i], a[j]] = [a[j]!, a[i]!]; i++; }
    }
    [a[i], a[hi]] = [a[hi]!, a[i]!];
    fijos.add(i);
    foto([lo, hi], i, 'q_parte', { p, menores: i - lo, mayores: hi - i, c: comps });
    sort(lo, i - 1);
    sort(i + 1, hi);
  };
  sort(0, a.length - 1);
  foto(null, -1, 'q_fin', { c: comps });
  return out;
}

function mergesort(entrada: number[]): FOrd[] {
  const a = entrada.slice();
  const out: FOrd[] = [];
  const fijos = new Set<number>();
  let comps = 0;
  const aux = a.length;
  const foto = (rango: [number, number] | null, clave: string, vars: FOrd['vars']): void => {
    out.push({ arr: a.slice(), rango, pivote: -1, fijos: new Set(fijos), comps, aux, clave, vars });
  };
  foto(null, 'm_inicio', { n: a.length });
  const sort = (lo: number, hi: number): void => {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    sort(lo, mid);
    sort(mid + 1, hi);
    const izq = a.slice(lo, mid + 1);
    const der = a.slice(mid + 1, hi + 1);
    let i = 0; let j = 0; let k = lo;
    while (i < izq.length && j < der.length) {
      comps++;
      a[k++] = izq[i]! <= der[j]! ? izq[i++]! : der[j++]!;
    }
    while (i < izq.length) a[k++] = izq[i++]!;
    while (j < der.length) a[k++] = der[j++]!;
    for (let q = lo; q <= hi; q++) fijos.add(q);
    foto([lo, hi], 'm_une', { a: izq.length, b: der.length, lo, hi, c: comps });
  };
  sort(0, a.length - 1);
  foto(null, 'm_fin', { c: comps });
  return out;
}

function crearOrdenacion(contenedor: HTMLElement, p: ParametrosTraza): Visualizacion {
  const R = lector(p.rotulos);
  const entradas = p.entradas ?? [];
  const algoritmos = p.algoritmos ?? [];
  let entrada = entradas[0]!;
  let algo = algoritmos[0]!;
  let frames: FOrd[] = [];
  let indice = 0;

  function recalcular(): void {
    frames = algo.tipo === 'merge' ? mergesort(entrada.valores) : quicksort(entrada.valores, algo.pivote ?? 'ultimo');
  }
  recalcular();

  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => (est ? 330 : Math.min(340, Math.max(290, Math.round(a * 0.4)))),
    dibujar: () => dibujar(indice),
  });

  function dibujar(i: number): void {
    indice = i;
    if (!marco.W()) return;
    const f = frames[Math.min(i, frames.length - 1)]!;
    const g = marco.capa;
    g.replaceChildren();
    const W = marco.W();
    const H = marco.H();
    const n = f.arr.length;
    const m = 8;
    const paso = (W - 2 * m) / n;
    const bw = Math.min(54, paso * 0.78);
    const x0 = m + (paso - bw) / 2;
    const base = H - 30;
    const max = Math.max(...f.arr);
    const altoMax = base - 70;

    texto(g, m, 14, R('contadores', { c: f.comps, aux: f.aux }), 'd-sub d-cab', 'start');

    if (f.rango) {
      caja(g, m + f.rango[0] * paso, 28, (f.rango[1] - f.rango[0] + 1) * paso, base - 24, 'mq-rango', 8);
    }
    f.arr.forEach((v, k) => {
      const h = Math.max(14, (v / max) * altoMax);
      const dentro = !f.rango || (k >= f.rango[0] && k <= f.rango[1]);
      let clase = 'forma';
      if (k === f.pivote) clase += ' mq-on';
      else if (f.fijos.has(k)) clase += ' mq-ok';
      else if (!dentro) clase += ' mq-dim';
      caja(g, x0 + k * paso, base - h, bw, h, clase, 4);
      texto(g, x0 + k * paso + bw / 2, base - h - 11, String(v), 'd-rotulo');
    });
    linea(g, m, base + 1, W - m, base + 1, 'd-enlace');
    if (f.pivote >= 0 && f.rango) {
      texto(g, x0 + f.pivote * paso + bw / 2, base + 16, R('marca_pivote'), 'd-sub d-cab');
    }
  }

  function narracion(i: number): string {
    const f = frames[Math.min(i, frames.length - 1)]!;
    return R(f.clave, f.vars);
  }

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'algoritmo', etiqueta: R('ctl_algoritmo'),
      opciones: algoritmos.map((o) => ({ id: o.id, etiqueta: o.etiqueta })), valor: algo.id,
      alCambiar(v) { algo = algoritmos.find((o) => o.id === v)!; recalcular(); mando.ir(0); mando.refrescar(); },
    },
    {
      tipo: 'opciones', id: 'entrada', etiqueta: R('ctl_entrada'),
      opciones: entradas.map((o) => ({ id: o.id, etiqueta: o.etiqueta })), valor: entrada.id,
      alCambiar(v) { entrada = entradas.find((o) => o.id === v)!; recalcular(); mando.ir(0); mando.refrescar(); },
    },
  ];
  const mando = crearMando(contenedor, {
    total: () => frames.length,
    ir: dibujar,
    texto: narracion,
    controles,
    intervalo: 1100,
  });
  cerrarPieza(contenedor, p);
  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

export function crearTrazaArray(contenedor: HTMLElement, p: ParametrosTraza): Visualizacion {
  return p.tarea === 'ordenacion' ? crearOrdenacion(contenedor, p) : crearBusqueda(contenedor, p);
}

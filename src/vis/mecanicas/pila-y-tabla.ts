/**
 * Mecánica «pila-y-tabla»: la memoria que usa una función que se llama a sí misma.
 *
 *  - `modo: "recursion"`: la pila de llamadas de factorial(n). Baja hasta el caso base y luego
 *    devuelve valores hacia arriba. Sin caso base la pila crece hasta desbordarse.
 *  - `modo: "dinamica"`: Fibonacci de tres formas —ingenua, memoizada y ascendente—, con el árbol
 *    de llamadas y el contador de llamadas, que es lo que enseña por qué importa la memoria.
 */

import { crearMando, type Control } from '../controles';
import type { Visualizacion } from '../lenguaje';
import { nodo } from '../lenguaje';
import { caja, cerrarPieza, circulo, crearMarco, envolver, lector, linea, texto, type ParamsBase } from './marco';

export interface ParametrosPila extends ParamsBase {
  modo: 'recursion' | 'dinamica';
  rotulos: Record<string, string>;
  /** recursion: cuántas llamadas caben en la pila antes de desbordarse. */
  limite?: number;
  metodos?: Array<{ id: 'ingenua' | 'memo' | 'tabla'; etiqueta: string }>;
}

/* -------------------------------------------------------------- recursión -- */

interface Marca { n: number; valor?: number }
interface FPila { pila: Marca[]; clave: string; vars: Record<string, string | number>; error?: boolean }

function framesFactorial(n: number, conBase: boolean, limite: number): FPila[] {
  const out: FPila[] = [];
  const pila: Marca[] = [];
  const foto = (clave: string, vars: FPila['vars'], error = false): void => {
    out.push({ pila: pila.map((m) => ({ ...m })), clave, vars, error });
  };
  const llamar = (k: number): number | null => {
    pila.push({ n: k });
    if (pila.length > limite) { foto('desborda', { n: k, limite }, true); return null; }
    if (conBase && k === 0) {
      pila[pila.length - 1]!.valor = 1;
      foto('base', {});
      pila.pop();
      return 1;
    }
    foto('llama', { n: k, m: k - 1 });
    const r = llamar(k - 1);
    if (r === null) return null;
    const v = k * r;
    pila[pila.length - 1]!.valor = v;
    foto('vuelve', { n: k, r, v });
    pila.pop();
    return v;
  };
  const total = llamar(n);
  if (total !== null) { out.push({ pila: [{ n, valor: total }], clave: 'fin', vars: { n, v: total } }); }
  return out;
}

function crearRecursion(contenedor: HTMLElement, p: ParametrosPila): Visualizacion {
  const R = lector(p.rotulos);
  const limite = p.limite ?? 8;
  let n = 4;
  let conBase = true;
  let frames = framesFactorial(n, conBase, limite);
  let indice = 0;

  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => (est ? 400 : Math.min(400, Math.max(340, Math.round(a * 0.42)))),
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
    const slot = Math.min(36, (H - 46) / (limite + 1));
    const bw = Math.min(300, W - 40);
    const x0 = (W - bw) / 2;
    const base = H - 20;

    // capacidad total de la pila: cada hueco, con la marca de desbordamiento arriba
    for (let k = 0; k < limite; k++) {
      caja(g, x0, base - (k + 1) * slot + 2, bw, slot - 4, 'mq-hueco', 6);
    }
    texto(g, x0, 10, R('titulo_pila', { n: limite }), 'd-sub d-cab', 'start');
    linea(g, x0 - 6, base + 1, x0 + bw + 6, base + 1, 'd-enlace');

    f.pila.forEach((m, k) => {
      const y = base - (k + 1) * slot + 2;
      const arriba = k === f.pila.length - 1;
      let clase = 'forma';
      if (f.error && arriba) clase += ' n-error-forma';
      else if (m.valor != null) clase += ' mq-ok';
      else if (arriba) clase += ' mq-on';
      caja(g, x0, y, bw, slot - 4, clase, 6);
      texto(g, x0 + 12, y + (slot - 4) / 2, R('llamada', { n: m.n }), 'd-rotulo', 'start');
      if (m.valor != null) texto(g, x0 + bw - 12, y + (slot - 4) / 2, `= ${m.valor}`, 'd-rotulo d-cab', 'end');
    });
  }

  const narracion = (i: number): string => {
    const f = frames[Math.min(i, frames.length - 1)]!;
    return R(f.clave, f.vars);
  };

  const controles: Control[] = [
    {
      tipo: 'deslizador', id: 'n', etiqueta: R('ctl_n'), min: 1, max: 7, valor: n,
      alCambiar(v) { n = v; frames = framesFactorial(n, conBase, limite); mando.ir(0); mando.refrescar(); },
    },
    {
      tipo: 'opciones', id: 'base', etiqueta: R('ctl_base'),
      opciones: [{ id: 'con', etiqueta: R('base_con') }, { id: 'sin', etiqueta: R('base_sin') }], valor: 'con',
      alCambiar(v) { conBase = v === 'con'; frames = framesFactorial(n, conBase, limite); mando.ir(0); mando.refrescar(); },
    },
  ];
  const mando = crearMando(contenedor, { total: () => frames.length, ir: dibujar, texto: narracion, controles, intervalo: 1100 });
  cerrarPieza(contenedor, p);
  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

/* ---------------------------------------------------------------- dinámica -- */

type Metodo = 'ingenua' | 'memo' | 'tabla';
type TipoLlamada = 'nueva' | 'rep' | 'hit' | 'base';
interface Llamada { id: number; n: number; padre: number; hijos: number[]; tipo: TipoLlamada; prof: number; x: number; fin: number }

const fib = (n: number): number => { let a = 0; let b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; };

function arbolFib(n: number, memo: boolean): Llamada[] {
  const todas: Llamada[] = [];
  const hecho = new Set<number>();
  const rec = (k: number, padre: number, prof: number): void => {
    const id = todas.length;
    const c: Llamada = { id, n: k, padre, hijos: [], prof, tipo: 'nueva', x: 0, fin: id };
    todas.push(c);
    if (padre >= 0) todas[padre]!.hijos.push(id);
    if (k <= 1) { c.tipo = 'base'; hecho.add(k); return; }
    if (memo && hecho.has(k)) { c.tipo = 'hit'; return; }
    if (!memo && hecho.has(k)) c.tipo = 'rep';
    rec(k - 1, id, prof + 1);
    rec(k - 2, id, prof + 1);
    c.fin = todas.length - 1;
    hecho.add(k);
  };
  rec(n, -1, 0);
  // x en unidades de hoja
  let hoja = 0;
  const colocar = (id: number): void => {
    const c = todas[id]!;
    if (!c.hijos.length) { c.x = hoja++; return; }
    c.hijos.forEach(colocar);
    c.x = (todas[c.hijos[0]!]!.x + todas[c.hijos[c.hijos.length - 1]!]!.x) / 2;
  };
  colocar(0);
  return todas;
}

function crearDinamica(contenedor: HTMLElement, p: ParametrosPila): Visualizacion {
  const R = lector(p.rotulos);
  const metodos = p.metodos ?? [];
  let metodo: Metodo = metodos[0]?.id ?? 'ingenua';
  let n = 5;
  let llamadas = arbolFib(n, false);
  let indice = 0;

  function recalcular(): void {
    llamadas = metodo === 'tabla' ? [] : arbolFib(n, metodo === 'memo');
  }
  const totalPasos = (): number => (metodo === 'tabla' ? n : llamadas.length);

  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => (est ? 400 : Math.min(380, Math.max(320, Math.round(a * 0.4)))),
    dibujar: () => dibujar(indice),
  });

  function dibujar(i: number): void {
    indice = i;
    if (!marco.W()) return;
    const g = marco.capa;
    g.replaceChildren();
    if (metodo === 'tabla') dibujarTabla(g, i);
    else dibujarArbol(g, i);
  }

  /** Leyenda al pie, partida en líneas si no cabe. Devuelve cuántas líneas ocupa. */
  function leyendaAbajo(g: SVGGElement, txt: string): number {
    const ls = envolver(txt, marco.W() - 16, 13);
    ls.forEach((l, k) => texto(g, 8, marco.H() - 12 - (ls.length - 1 - k) * 17, l, 'd-sub', 'start'));
    return ls.length;
  }

  function dibujarArbol(g: SVGGElement, i: number): void {
    const W = marco.W();
    const H = marco.H();
    const hojas = Math.max(...llamadas.map((c) => c.x)) + 1;
    const prof = Math.max(...llamadas.map((c) => c.prof)) + 1;
    const dx = Math.min(44, (W - 24) / hojas);
    const x0 = (W - dx * (hojas - 1)) / 2;
    const top = metodo === 'memo' ? 74 : 58;
    const leyenda = leyendaAbajo(g, metodo === 'memo' ? R('leyenda_memo') : R('leyenda_ingenua'));
    const dy = Math.min(46, (H - top - 30 - leyenda * 17) / Math.max(1, prof - 1));
    const X = (c: Llamada): number => x0 + c.x * dx;
    const Y = (c: Llamada): number => top + c.prof * dy;
    const visibles = llamadas.slice(0, i + 1);
    const actual = visibles[visibles.length - 1]!;
    const nCalc = visibles.length;

    texto(g, 8, 14, R('llamadas', { k: nCalc, total: llamadas.length }), 'd-sub d-cab', 'start');

    for (const c of visibles) {
      if (c.padre >= 0) linea(g, X(llamadas[c.padre]!), Y(llamadas[c.padre]!), X(c), Y(c), 'd-enlace');
    }
    for (const c of visibles) {
      let clase = 'forma';
      if (c.id === actual.id) clase += ' mq-on';
      else if (c.tipo === 'rep') clase += ' mq-rep';
      else if (c.tipo === 'hit') clase += ' mq-hit';
      else if (c.tipo === 'base') clase += ' mq-visto';
      circulo(g, X(c), Y(c), 13, clase);
      texto(g, X(c), Y(c), String(c.n), 'd-sub d-cab');
    }
    // la memoria, solo en la versión memoizada: valores de las llamadas ya terminadas
    if (metodo === 'memo') {
      const guardados = new Set<number>();
      for (const c of visibles) if (c.tipo !== 'hit' && c.fin <= i) guardados.add(c.n);
      const lista = [...guardados].filter((k) => k >= 2).sort((x, y) => x - y).map((k) => `f(${k})=${fib(k)}`);
      if (lista.length) envolver(R('memoria', { lista: lista.join('  ') }), W - 16, 13).forEach((l, k) => texto(g, 8, 32 + k * 17, l, 'd-sub', 'start'));
    }
  }

  function dibujarTabla(g: SVGGElement, i: number): void {
    const W = marco.W();
    const H = marco.H();
    const celdas = n + 1;
    const cw = Math.min(60, (W - 24) / celdas);
    const x0 = (W - cw * celdas) / 2;
    const y0 = H / 2 - 10;
    texto(g, 8, 14, R('operaciones', { k: Math.max(0, i - 1) }), 'd-sub d-cab', 'start');
    leyendaAbajo(g, R('leyenda_tabla'));
    for (let k = 0; k <= n; k++) {
      const lleno = k <= Math.min(i + 1, n) && (k <= 1 || k <= i + 1);
      const actual = k === Math.min(i + 1, n) && k >= 2;
      caja(g, x0 + k * cw + 2, y0, cw - 4, 40, `forma${actual ? ' mq-on' : lleno ? ' mq-ok' : ''}`, 6);
      texto(g, x0 + k * cw + cw / 2, y0 + 20, lleno ? String(fib(k)) : '?', 'd-rotulo');
      texto(g, x0 + k * cw + cw / 2, y0 + 40 + 12, `f(${k})`, 'd-sub');
      if (actual) {
        for (const d of [1, 2]) {
          const cx = x0 + (k - d) * cw + cw / 2;
          const ruta = nodo('path', {
            d: `M${cx},${y0 - 2} C${cx},${y0 - 40} ${x0 + k * cw + cw / 2},${y0 - 40} ${x0 + k * cw + cw / 2},${y0 - 4}`,
            class: 'd-enlace on', fill: 'none', 'marker-end': `url(#${marco.flecha})`, 'stroke-width': 2,
          });
          g.append(ruta);
        }
      }
    }
  }

  function narracion(i: number): string {
    if (metodo === 'tabla') {
      const k = Math.min(i + 1, n);
      if (i === 0) return R('t_base');
      return R('t_calcula', { k, a: k - 1, b: k - 2, v: fib(k), va: fib(k - 1), vb: fib(k - 2) });
    }
    const c = llamadas[Math.min(i, llamadas.length - 1)]!;
    if (c.tipo === 'base') return R('c_base', { n: c.n });
    if (c.tipo === 'hit') return R('c_hit', { n: c.n, v: fib(c.n) });
    if (c.tipo === 'rep') return R('c_rep', { n: c.n, a: c.n - 1, b: c.n - 2 });
    return R('c_nueva', { n: c.n, a: c.n - 1, b: c.n - 2 });
  }

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'metodo', etiqueta: R('ctl_metodo'),
      opciones: metodos.map((m) => ({ id: m.id, etiqueta: m.etiqueta })), valor: metodo,
      alCambiar(v) { metodo = v as Metodo; recalcular(); mando.ir(0); mando.refrescar(); },
    },
    {
      tipo: 'deslizador', id: 'n', etiqueta: R('ctl_n'), min: 3, max: 7, valor: n,
      alCambiar(v) { n = v; recalcular(); mando.ir(0); mando.refrescar(); },
    },
  ];
  recalcular();
  const mando = crearMando(contenedor, { total: totalPasos, ir: dibujar, texto: narracion, controles, intervalo: 900 });
  cerrarPieza(contenedor, p);
  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

export function crearPilaYTabla(contenedor: HTMLElement, p: ParametrosPila): Visualizacion {
  return p.modo === 'dinamica' ? crearDinamica(contenedor, p) : crearRecursion(contenedor, p);
}

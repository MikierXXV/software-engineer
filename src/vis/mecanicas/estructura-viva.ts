/**
 * Mecánica «estructura-viva»: una estructura de datos y las operaciones que se le hacen.
 *
 * Cada variante de la ficha declara un `tipo` (array-lista, pila-cola, hash, bst, heap, trie), su
 * estado inicial, un `guion` de operaciones —que se recorre paso a paso— y `acciones`, botones que
 * añaden más operaciones al final para jugar libremente. Las operaciones se SIMULAN de verdad: el
 * contador de pasos que se ve es el que cuesta la operación, que es el puente con la notación O.
 *
 * Cada tipo es un `Modelo`: sabe crear su fotograma inicial, aplicar una operación (devuelve los
 * fotogramas que la componen) y dibujarse. El motor de abajo no sabe nada de ninguna estructura.
 */

import { crearMando, type Control, type Mando } from '../controles';
import type { Visualizacion } from '../lenguaje';
import { caja, cerrarPieza, circulo, crearMarco, envolver, lector, linea, texto, type ParamsBase } from './marco';

/* ------------------------------------------------------------------ tipos -- */

type Vars = Record<string, string | number>;
type Lector = (clave: string, vars?: Vars) => string;
export interface Op { op: string; valor?: number | string; pos?: number }

export interface VarianteEstructura {
  id: string;
  etiqueta: string;
  tipo: 'array-lista' | 'pila-cola' | 'hash' | 'bst' | 'heap' | 'trie';
  inicial?: Array<number | string>;
  capacidad?: number;
  casillas?: number[];
  guion: Op[];
  /** Valores que toman, por turnos, las operaciones con `valor: "siguiente"`. */
  reserva?: Array<number | string>;
  acciones?: Array<{ etiqueta: string; op: Op }>;
}

export interface ParametrosEstructura extends ParamsBase {
  rotulos: Record<string, string>;
  variantes: VarianteEstructura[];
}

interface FBase { clave: string; vars: Vars }
interface Ctx { g: SVGGElement; W: number; H: number; est: boolean; R: Lector; flecha: string }
interface ControlModelo { id: string; etiqueta: string; opciones: Array<{ id: string; etiqueta: string }>; valor: string }
interface Modelo<F extends FBase> {
  inicial(): F;
  aplicar(prev: F, op: Op, valor: number | string | undefined): F[];
  dibujar(c: Ctx, f: F): void;
  alto(W: number, est: boolean): number;
  controles?: ControlModelo[];
}

const copia = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const num = (v: unknown): number => Number(v);

function rotulo(g: SVGElement, x: number, y: number, s: string, anchor: 'start' | 'middle' | 'end' = 'start'): void {
  texto(g, x, y, s, 'd-sub d-cab', anchor);
}

/* ------------------------------------------------------- array y lista -- */

interface FAL extends FBase {
  cap: number;
  arr: Array<number | null>;
  lst: number[];
  hiA: Record<number, string>;
  hiL: Record<number, string>;
  costA: number;
  costL: number;
}

function modeloArrayLista(v: VarianteEstructura): Modelo<FAL> {
  const inicial = (v.inicial ?? []).map(num);
  const cap0 = v.capacidad ?? inicial.length + 1;
  const base = (): FAL => ({
    clave: 'al_ini', vars: { n: cap0 }, cap: cap0, arr: [...inicial, ...Array<null>(cap0 - inicial.length).fill(null)],
    lst: inicial.slice(), hiA: {}, hiL: {}, costA: 0, costL: 0,
  });
  const cuenta = (a: Array<number | null>): number => a.filter((x) => x !== null).length;

  return {
    inicial: base,
    alto: () => 200,
    aplicar(prev, op, valor) {
      const out: FAL[] = [];
      const f: FAL = { ...copia(prev), hiA: {}, hiL: {}, costA: 0, costL: 0 };
      const emite = (clave: string, vars: Vars): void => { out.push({ ...copia(f), clave, vars }); };
      const n = cuenta(f.arr);
      if (op.op === 'insertar') {
        const pos = Math.max(0, Math.min(n, op.pos ?? n));
        const val = num(valor);
        if (n === f.cap) {
          f.arr = [...f.arr, ...Array<null>(f.cap).fill(null)];
          f.cap *= 2;
          f.costA += n;
          f.hiA = Object.fromEntries(Array.from({ length: n }, (_, k) => [k, 'copia']));
          emite('al_crece', { n });
          f.hiA = {};
        }
        const k = n - pos;
        for (let i = n - 1; i >= pos; i--) f.arr[i + 1] = f.arr[i]!;
        f.costA += k;
        f.hiA = Object.fromEntries(Array.from({ length: k }, (_, j) => [pos + 1 + j, 'mueve']));
        emite(k ? 'al_desplaza' : 'al_sin_desplaza', { pos, k });
        f.arr[pos] = val;
        f.costA += 1;
        f.hiA = { [pos]: 'nuevo' };
        emite('al_escribe', { v: val, pos, c: f.costA });
        f.hiA = {};
        f.hiL = Object.fromEntries(Array.from({ length: pos }, (_, j) => [j, 'visto']));
        f.costL += pos;
        emite(pos ? 'al_recorre' : 'al_cabeza', { pos });
        f.lst.splice(pos, 0, val);
        f.costL += 2;
        f.hiL = { [pos]: 'nuevo', ...(pos > 0 ? { [pos - 1]: 'puntero' } : {}) };
        emite('al_enlaza', { v: val, c: f.costL });
      } else if (op.op === 'borrar') {
        if (!n) { emite('al_vacio', {}); return out; }
        const pos = Math.max(0, Math.min(n - 1, op.pos ?? n - 1));
        const quitado = f.arr[pos]!;
        const k = n - pos - 1;
        for (let i = pos; i < n - 1; i++) f.arr[i] = f.arr[i + 1]!;
        f.arr[n - 1] = null;
        f.costA += k + 1;
        f.hiA = Object.fromEntries(Array.from({ length: k }, (_, j) => [pos + j, 'mueve']));
        emite('al_borra', { pos, k, c: f.costA });
        f.hiA = {};
        f.hiL = Object.fromEntries(Array.from({ length: pos }, (_, j) => [j, 'visto']));
        f.costL += pos;
        emite(pos ? 'al_recorre' : 'al_cabeza_borra', { pos });
        f.lst.splice(pos, 1);
        f.costL += 1;
        f.hiL = pos > 0 ? { [pos - 1]: 'puntero' } : {};
        emite('al_desenlaza', { v: quitado, c: f.costL });
      } else {
        if (!n) { emite('al_vacio', {}); return out; }
        const pos = Math.max(0, Math.min(n - 1, op.pos ?? 0));
        f.costA = 1;
        f.hiA = { [pos]: 'lee' };
        emite('al_acceso_ar', { pos });
        f.hiA = {};
        f.costL = pos + 1;
        f.hiL = Object.fromEntries(Array.from({ length: pos + 1 }, (_, j) => [j, j === pos ? 'lee' : 'visto']));
        emite('al_acceso_li', { pos, c: pos + 1 });
      }
      return out;
    },
    dibujar({ g, W, R: Rr, flecha }, f) {
      const cw = Math.min(46, (W - 16) / f.cap);
      const x0 = (W - cw * f.cap) / 2;
      rotulo(g, 8, 12, Rr('al_t_array', { c: f.costA }));
      f.arr.forEach((val, k) => {
        const hi = f.hiA[k];
        const clase = `forma${hi === 'nuevo' ? ' mq-ok' : hi === 'mueve' || hi === 'lee' ? ' mq-on' : hi === 'copia' ? ' mq-visto' : val === null ? ' mq-dim' : ''}`;
        caja(g, x0 + k * cw + 1, 26, cw - 2, 32, clase, 5);
        if (val !== null) texto(g, x0 + k * cw + cw / 2, 42, String(val), cw < 30 ? 'd-sub d-cab' : 'd-rotulo');
        texto(g, x0 + k * cw + cw / 2, 58 + 10, String(k), 'd-sub');
      });
      rotulo(g, 8, 100, Rr('al_t_lista', { c: f.costL }));
      const maxN = Math.max(f.lst.length, f.cap);
      const paso = Math.min(70, (W - 16) / (maxN + 0.3));
      const nw = Math.min(38, paso * 0.62);
      f.lst.forEach((val, k) => {
        const x = 8 + k * paso;
        const y = 116 + (k % 2 ? 14 : 0);
        const hi = f.hiL[k];
        const clase = `forma${hi === 'nuevo' ? ' mq-ok' : hi === 'lee' || hi === 'puntero' ? ' mq-on' : hi === 'visto' ? ' mq-visto' : ''}`;
        caja(g, x, y, nw, 32, clase, 5);
        texto(g, x + nw / 2, y + 16, String(val), nw < 30 ? 'd-sub d-cab' : 'd-rotulo');
        if (k < f.lst.length - 1) {
          const sig = 116 + ((k + 1) % 2 ? 14 : 0);
          linea(g, x + nw, y + 16, x + paso, sig + 16, `d-enlace${hi === 'puntero' || hi === 'nuevo' ? ' on' : ''}`, { 'marker-end': `url(#${flecha})`, 'stroke-width': hi === 'puntero' || hi === 'nuevo' ? 3 : 1.5 });
        } else {
          texto(g, x + nw + 8, y + 16, '∅', 'd-sub', 'start');
        }
      });
    },
  };
}

/* ------------------------------------------------------------- pila y cola -- */

interface FPC extends FBase { pila: number[]; cola: number[]; sP: number[]; sC: number[]; nuevo: number; sale: number; sig: number }
const CAP_PC = 6;

function modeloPilaCola(v: VarianteEstructura): Modelo<FPC> {
  return {
    inicial: () => ({ clave: 'pc_ini', vars: {}, pila: [], cola: [], sP: [], sC: [], nuevo: -1, sale: -1, sig: num(v.inicial?.[0] ?? 1) }),
    alto: (_W, est) => (est ? 270 : 260),
    aplicar(prev, op, valor) {
      const f: FPC = { ...copia(prev), nuevo: -1, sale: -1 };
      if (op.op === 'meter') {
        const val = valor === undefined || valor === 'siguiente' ? f.sig : num(valor);
        if (f.pila.length >= CAP_PC) { f.clave = 'pc_llena'; f.vars = { v: val }; return [f]; }
        f.pila.push(val); f.cola.push(val); f.sig = Math.max(f.sig, val) + 1;
        f.nuevo = val; f.clave = 'pc_mete'; f.vars = { v: val };
        return [f];
      }
      if (!f.pila.length) { f.clave = 'pc_vacia'; f.vars = {}; return [f]; }
      const p = f.pila.pop()!;
      const c = f.cola.shift()!;
      f.sP.push(p); f.sC.push(c); f.sale = 1;
      f.clave = 'pc_saca'; f.vars = { p, c };
      return [f];
    },
    dibujar({ g, W, H, R: Rr }, f) {
      const colW = Math.min(110, W * 0.3);
      const slot = Math.min(28, (H - 78) / CAP_PC);
      const base = H - 36;
      rotulo(g, 8, 12, Rr('pc_titulo_pila'));
      linea(g, 8, base + 1, 8 + colW - 22, base + 1, 'd-enlace');
      f.pila.forEach((val, k) => {
        const y = base - (k + 1) * slot;
        const arriba = k === f.pila.length - 1;
        caja(g, 8, y + 2, colW - 40, slot - 4, `forma${val === f.nuevo ? ' mq-ok' : arriba ? ' mq-on' : ''}`, 5);
        texto(g, 8 + (colW - 40) / 2, y + slot / 2, String(val), 'd-rotulo');
        if (arriba) texto(g, colW - 28, y + slot / 2, Rr('pc_cima'), 'd-sub', 'start');
      });
      texto(g, 8, H - 14, Rr('pc_salida', { lista: f.sP.length ? f.sP.join(' · ') : Rr('pc_ninguna') }), 'd-sub', 'start');

      const x0 = colW + 16;
      rotulo(g, x0, 12, Rr('pc_titulo_cola'));
      const cw = Math.min(40, (W - x0 - 8) / CAP_PC);
      const y0 = H / 2 - 24;
      f.cola.forEach((val, k) => {
        caja(g, x0 + k * cw + 1, y0, cw - 2, 34, `forma${val === f.nuevo ? ' mq-ok' : k === 0 ? ' mq-on' : ''}`, 5);
        texto(g, x0 + k * cw + cw / 2, y0 + 17, String(val), 'd-rotulo');
      });
      if (f.cola.length) {
        const unico = f.cola.length === 1;
        texto(g, x0 + cw / 2, y0 - 12, unico ? Rr('pc_frente_final') : Rr('pc_frente'), 'd-sub', unico ? 'start' : 'middle');
        if (!unico) texto(g, x0 + (f.cola.length - 0.5) * cw, y0 + 34 + 14, Rr('pc_final'), 'd-sub', 'middle');
      }
      const lineas = envolver(Rr('pc_salida', { lista: f.sC.length ? f.sC.join(' · ') : Rr('pc_ninguna') }), W - x0 - 8, 13);
      lineas.forEach((l, k) => texto(g, x0, H - 14 - (lineas.length - 1 - k) * 17, l, 'd-sub', 'start'));
    },
  };
}

/* -------------------------------------------------------------------- hash -- */

interface FH extends FBase { m: number; cubos: string[][]; cubo: number; nuevo: string; lee: number }

function hashDe(clave: string, m: number, funcion: string): number {
  if (funcion === 'mala') return clave.length % m;
  let h = 7;
  for (const ch of clave) h = (h * 31 + ch.charCodeAt(0)) % 1000003;
  return h % m;
}

function modeloHash(v: VarianteEstructura, R: Lector, opc: Record<string, string>): Modelo<FH> {
  void R;
  const m = Number(opc.casillas ?? v.casillas?.[0] ?? 7);
  const funcion = opc.funcion ?? 'buena';
  const controles: ControlModelo[] = [
    { id: 'funcion', etiqueta: R('h_ctl_funcion'), opciones: [{ id: 'buena', etiqueta: R('h_f_buena') }, { id: 'mala', etiqueta: R('h_f_mala') }], valor: funcion },
    { id: 'casillas', etiqueta: R('h_ctl_casillas'), opciones: (v.casillas ?? [m]).map((c) => ({ id: String(c), etiqueta: String(c) })), valor: String(m) },
  ];
  return {
    controles,
    alto: () => 56 + m * 27,
    inicial: () => ({ clave: 'h_ini', vars: { m }, m, cubos: Array.from({ length: m }, () => [] as string[]), cubo: -1, nuevo: '', lee: -1 }),
    aplicar(prev, op, valor) {
      const f: FH = { ...copia(prev), cubo: -1, nuevo: '', lee: -1 };
      const k = String(valor ?? '');
      const i = hashDe(k, m, funcion);
      f.cubo = i;
      if (op.op === 'insertar') {
        if (f.cubos[i]!.includes(k)) { f.clave = 'h_existe'; f.vars = { k }; return [f]; }
        const antes = f.cubos[i]!.length;
        f.cubos[i]!.push(k);
        f.nuevo = k;
        f.clave = antes ? 'h_colision' : 'h_inserta';
        f.vars = { k, i, n: antes };
      } else {
        const pos = f.cubos[i]!.indexOf(k);
        f.lee = pos;
        f.clave = pos >= 0 ? 'h_busca' : 'h_busca_no';
        f.vars = { k, i, pasos: pos >= 0 ? pos + 1 : f.cubos[i]!.length };
      }
      return [f];
    },
    dibujar({ g, W, H, R: Rr, flecha }, f) {
      const ocup = f.cubos.filter((c) => c.length).length;
      const max = Math.max(0, ...f.cubos.map((c) => c.length));
      texto(g, 8, 12, Rr('h_resumen', { ocup, m: f.m, max }), 'd-sub d-cab', 'start');
      const rh = Math.min(30, (H - 36) / f.m);
      const nw = Math.min(54, (W - 70) / Math.max(4, max + 0.5));
      f.cubos.forEach((cadena, r) => {
        const y = 30 + r * rh;
        const activo = r === f.cubo;
        caja(g, 8, y, 28, rh - 4, `forma${activo ? ' mq-on' : ''}`, 4);
        texto(g, 22, y + (rh - 4) / 2, String(r), 'd-sub d-cab');
        let xPrev = 36;
        cadena.forEach((k, j) => {
          const x = 48 + j * (nw + 12);
          linea(g, xPrev, y + (rh - 4) / 2, x, y + (rh - 4) / 2, 'd-enlace', { 'marker-end': `url(#${flecha})` });
          const nuevo = k === f.nuevo;
          const lee = activo && f.lee === j;
          caja(g, x, y, nw, rh - 4, `forma${nuevo ? ' mq-ok' : lee ? ' mq-on' : activo && f.lee >= 0 && j < f.lee ? ' mq-visto' : ''}`, 4);
          texto(g, x + nw / 2, y + (rh - 4) / 2, k, 'd-sub d-cab');
          xPrev = x + nw;
        });
      });
    },
  };
}

/* ---------------------------------------------------------- árbol binario -- */

interface NB { v: number; i: NB | null; d: NB | null }
interface FB extends FBase { raiz: NB | null; camino: number[]; nuevo: number; hallado: number }

function insertarBst(raiz: NB | null, v: number, camino: number[]): { raiz: NB; nuevo: boolean } {
  if (!raiz) return { raiz: { v, i: null, d: null }, nuevo: true };
  camino.push(raiz.v);
  if (v === raiz.v) return { raiz, nuevo: false };
  if (v < raiz.v) { const r = insertarBst(raiz.i, v, camino); raiz.i = r.raiz; return { raiz, nuevo: r.nuevo }; }
  const r = insertarBst(raiz.d, v, camino);
  raiz.d = r.raiz;
  return { raiz, nuevo: r.nuevo };
}

interface Pos { x: number; y: number; v: number; padre: number }

function disponerArbol(raiz: NB | null): Pos[] {
  const out: Pos[] = [];
  let k = 0;
  const rec = (n: NB | null, prof: number, padre: number): void => {
    if (!n) return;
    rec(n.i, prof + 1, n.v);
    out.push({ x: k++, y: prof, v: n.v, padre });
    rec(n.d, prof + 1, n.v);
  };
  rec(raiz, 0, -1);
  return out;
}

function modeloBst(v: VarianteEstructura, R: Lector): Modelo<FB> {
  void R;
  let semilla: NB | null = null;
  for (const x of v.inicial ?? []) semilla = insertarBst(semilla, num(x), []).raiz;
  return {
    alto: (_W, est) => (est ? 300 : 300),
    inicial: () => ({ clave: 'b_ini', vars: {}, raiz: copia(semilla), camino: [], nuevo: -1, hallado: -1 }),
    aplicar(prev, op, valor) {
      const f: FB = { ...copia(prev), camino: [], nuevo: -1, hallado: -1 };
      const val = num(valor);
      const camino: number[] = [];
      if (op.op === 'insertar') {
        const vacio = !f.raiz;
        const r = insertarBst(f.raiz, val, camino);
        f.raiz = r.raiz;
        f.camino = camino;
        if (!r.nuevo) { f.clave = 'b_dup'; f.vars = { v: val }; return [f]; }
        f.nuevo = val;
        f.clave = vacio ? 'b_raiz' : 'b_inserta';
        f.vars = { v: val, camino: camino.join(' → '), n: camino.length };
        return [f];
      }
      let n = f.raiz;
      while (n) {
        camino.push(n.v);
        if (n.v === val) break;
        n = val < n.v ? n.i : n.d;
      }
      f.camino = camino;
      f.hallado = n ? val : -1;
      f.clave = n ? 'b_busca' : 'b_busca_no';
      f.vars = { v: val, camino: camino.length ? camino.join(' → ') : '—', n: camino.length };
      return [f];
    },
    dibujar({ g, W, H }, f) {
      const pos = disponerArbol(f.raiz);
      if (!pos.length) return;
      const prof = Math.max(...pos.map((p) => p.y)) + 1;
      const dx = Math.min(54, (W - 40) / pos.length);
      const x0 = (W - dx * (pos.length - 1)) / 2;
      const dy = Math.min(60, (H - 50) / Math.max(1, prof - 1 || 1));
      const P = new Map(pos.map((p) => [p.v, [x0 + p.x * dx, 30 + p.y * dy] as const]));
      for (const p of pos) {
        if (p.padre < 0) continue;
        const a = P.get(p.padre)!;
        const b = P.get(p.v)!;
        linea(g, a[0], a[1], b[0], b[1], `d-enlace${f.camino.includes(p.v) && f.camino.includes(p.padre) ? ' on' : ''}`);
      }
      for (const p of pos) {
        const [x, y] = P.get(p.v)!;
        const enCamino = f.camino.includes(p.v);
        const clase = `forma${p.v === f.nuevo || p.v === f.hallado ? ' mq-ok' : enCamino ? ' mq-on' : ''}`;
        circulo(g, x, y, 15, clase);
        texto(g, x, y, String(p.v), 'd-sub d-cab');
      }
    },
  };
}

/* -------------------------------------------------------------------- heap -- */

interface FHP extends FBase { a: number[]; par: [number, number] | null; marca: number; sacados: number[] }

function modeloHeap(v: VarianteEstructura, R: Lector): Modelo<FHP> {
  void R;
  const inicial = (v.inicial ?? []).map(num);
  return {
    alto: () => 340,
    inicial: () => ({ clave: 'hp_ini', vars: {}, a: inicial.slice(), par: null, marca: -1, sacados: [] }),
    aplicar(prev, op, valor) {
      const out: FHP[] = [];
      const f: FHP = { ...copia(prev), par: null, marca: -1 };
      const emite = (clave: string, vars: Vars): void => { out.push({ ...copia(f), clave, vars }); };
      if (op.op === 'insertar') {
        const val = num(valor);
        f.a.push(val);
        let i = f.a.length - 1;
        f.marca = i;
        emite('hp_pone', { v: val, i });
        let swaps = 0;
        if (i === 0 || f.a[(i - 1) >> 1]! <= val) {
          if (i > 0) emite('hp_pone_ok', { v: val, p: f.a[(i - 1) >> 1]! });
          else emite('hp_fin_ins', { v: val, s: 0 });
          return out;
        }
        while (i > 0 && f.a[(i - 1) >> 1]! > f.a[i]!) {
          const p = (i - 1) >> 1;
          const pv = f.a[p]!;
          [f.a[p], f.a[i]] = [f.a[i]!, f.a[p]!];
          f.par = [p, i]; f.marca = p; swaps++;
          emite('hp_sube', { v: val, p: pv });
          i = p;
        }
        emite('hp_fin_ins', { v: val, s: swaps });
        return out;
      }
      if (!f.a.length) { emite('hp_vacio', {}); return out; }
      const raiz = f.a[0]!;
      const ultimo = f.a.pop()!;
      f.sacados.push(raiz);
      if (f.a.length) f.a[0] = ultimo;
      f.marca = 0;
      emite('hp_saca', { v: raiz, u: ultimo });
      let i = 0;
      let swaps = 0;
      while (f.a.length) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < f.a.length && f.a[l]! < f.a[m]!) m = l;
        if (r < f.a.length && f.a[r]! < f.a[m]!) m = r;
        if (m === i) break;
        const val = f.a[i]!;
        const h = f.a[m]!;
        [f.a[i], f.a[m]] = [f.a[m]!, f.a[i]!];
        f.par = [i, m]; f.marca = m; swaps++;
        emite('hp_baja', { v: val, h });
        i = m;
      }
      emite('hp_fin_ext', { s: swaps });
      return out;
    },
    dibujar({ g, W, H, R: Rr }, f) {
      const n = f.a.length;
      texto(g, 8, 12, Rr('hp_extraidos', { lista: f.sacados.length ? f.sacados.join(' · ') : Rr('hp_ninguno') }), 'd-sub d-cab', 'start');
      const niveles = Math.max(1, Math.ceil(Math.log2(Math.max(n, 1) + 1)));
      const alto = H - 100;
      const dy = niveles > 1 ? Math.min(54, alto / (niveles - 1)) : 0;
      const pos = (i: number): [number, number] => {
        const nivel = Math.floor(Math.log2(i + 1));
        const idx = i + 1 - 2 ** nivel;
        return [8 + ((idx + 0.5) / 2 ** nivel) * (W - 16), 40 + nivel * dy];
      };
      for (let i = 1; i < n; i++) {
        const [x1, y1] = pos((i - 1) >> 1);
        const [x2, y2] = pos(i);
        const on = f.par && f.par.includes(i) && f.par.includes((i - 1) >> 1);
        linea(g, x1, y1, x2, y2, `d-enlace${on ? ' on' : ''}`, { 'stroke-width': on ? 3 : 1.5 });
      }
      for (let i = 0; i < n; i++) {
        const [x, y] = pos(i);
        circulo(g, x, y, 14, `forma${f.par?.includes(i) ? ' mq-on' : i === f.marca ? ' mq-ok' : ''}`);
        texto(g, x, y, String(f.a[i]), 'd-sub d-cab');
      }
      // el mismo heap, como array
      const cw = Math.min(38, (W - 16) / Math.max(n, 6));
      const x0 = 8;
      const y0 = H - 46;
      f.a.forEach((val, i) => {
        caja(g, x0 + i * cw + 1, y0, cw - 2, 26, `forma${f.par?.includes(i) ? ' mq-on' : i === f.marca ? ' mq-ok' : ''}`, 4);
        texto(g, x0 + i * cw + cw / 2, y0 + 13, String(val), 'd-sub d-cab');
        texto(g, x0 + i * cw + cw / 2, y0 + 26 + 10, String(i), 'd-sub');
      });
    },
  };
}

/* -------------------------------------------------------------------- trie -- */

interface FT extends FBase { palabras: string[]; camino: string; nuevos: string[]; sub: string }

function modeloTrie(v: VarianteEstructura, R: Lector): Modelo<FT> {
  void R;
  return {
    alto: () => 340,
    inicial: () => ({ clave: 'tr_ini', vars: {}, palabras: (v.inicial ?? []).map(String), camino: '', nuevos: [], sub: '' }),
    aplicar(prev, op, valor) {
      const f: FT = { ...copia(prev), camino: '', nuevos: [], sub: '' };
      const w = String(valor ?? '');
      const prefijos = (palabra: string): string[] => Array.from({ length: palabra.length }, (_, k) => palabra.slice(0, k + 1));
      if (op.op === 'insertar') {
        const existentes = new Set(f.palabras.flatMap(prefijos));
        const nuevos = prefijos(w).filter((p) => !existentes.has(p));
        f.camino = w;
        if (f.palabras.includes(w)) { f.clave = 'tr_ya'; f.vars = { w }; return [f]; }
        f.palabras.push(w);
        f.nuevos = nuevos;
        f.clave = 'tr_inserta';
        f.vars = { w, n: nuevos.length };
        return [f];
      }
      const hay = f.palabras.some((p) => p.startsWith(w));
      if (!hay) { f.clave = 'tr_nada'; f.vars = { p: w }; return [f]; }
      const sug = f.palabras.filter((p) => p.startsWith(w)).sort();
      f.camino = w; f.sub = w;
      f.clave = 'tr_prefijo';
      f.vars = { p: w, n: sug.length, lista: sug.join(', ') };
      return [f];
    },
    dibujar({ g, W, H, R: Rr }, f) {
      const palabras = [...f.palabras].sort();
      const ids = new Set<string>(['']);
      for (const p of palabras) for (let k = 1; k <= p.length; k++) ids.add(p.slice(0, k));
      const lista = [...ids].sort();
      const hijos = (id: string): string[] => lista.filter((x) => x.length === id.length + 1 && x.startsWith(id));
      const xs = new Map<string, number>();
      let hoja = 0;
      const colocar = (id: string): number => {
        const hs = hijos(id);
        if (!hs.length) { xs.set(id, hoja++); return xs.get(id)!; }
        const cs = hs.map(colocar);
        xs.set(id, (cs[0]! + cs[cs.length - 1]!) / 2);
        return xs.get(id)!;
      };
      colocar('');
      const prof = Math.max(...lista.map((x) => x.length)) + 1;
      const reservado = 64;
      const dx = Math.min(58, (W - 40) / Math.max(1, hoja - 1 || 1));
      const x0 = (W - dx * (hoja - 1)) / 2;
      const dy = Math.min(52, (H - reservado - 30) / Math.max(1, prof - 1));
      const X = (id: string): number => x0 + xs.get(id)! * dx;
      const Y = (id: string): number => 26 + id.length * dy;
      const enCamino = (id: string): boolean => f.camino !== '' && f.camino.startsWith(id);
      for (const id of lista) {
        if (!id) continue;
        const padre = id.slice(0, -1);
        linea(g, X(padre), Y(padre), X(id), Y(id), `d-enlace${enCamino(id) ? ' on' : ''}`, { 'stroke-width': enCamino(id) ? 3 : 1.5 });
      }
      for (const id of lista) {
        const fin = palabras.includes(id);
        const bajoPrefijo = f.sub !== '' && id.startsWith(f.sub);
        const clase = `forma${f.nuevos.includes(id) ? ' mq-ok' : id === f.sub && f.sub ? ' mq-on' : bajoPrefijo ? ' mq-visto' : enCamino(id) && id ? ' mq-on' : ''}`;
        if (fin) circulo(g, X(id), Y(id), 17, 'mq-origen');
        circulo(g, X(id), Y(id), 13, clase);
        texto(g, X(id), Y(id), id ? id.slice(-1) : '·', 'd-sub d-cab');
      }
      const ls = envolver(Rr('tr_palabras', { lista: palabras.join(', ') || Rr('hp_ninguno') }), W - 16, 13);
      ls.forEach((l, k) => texto(g, 8, H - 12 - (ls.length - 1 - k) * 17, l, 'd-sub', 'start'));
      texto(g, 8, H - 12 - ls.length * 17 - 2, Rr('tr_leyenda'), 'd-sub', 'start');
    },
  };
}

/* ------------------------------------------------------------------- motor -- */

type ModeloAny = Modelo<FBase & Record<string, unknown>>;

function crearModelo(v: VarianteEstructura, R: Lector, opc: Record<string, string>): ModeloAny {
  const m = {
    'array-lista': () => modeloArrayLista(v),
    'pila-cola': () => modeloPilaCola(v),
    hash: () => modeloHash(v, R, opc),
    bst: () => modeloBst(v, R),
    heap: () => modeloHeap(v, R),
    trie: () => modeloTrie(v, R),
  }[v.tipo]();
  return m as unknown as ModeloAny;
}

export function crearEstructuraViva(contenedor: HTMLElement, p: ParametrosEstructura): Visualizacion {
  const R = lector(p.rotulos);
  let variante = p.variantes[0]!;
  const opciones: Record<string, string> = {};
  let modelo = crearModelo(variante, R, opciones);
  let frames: Array<FBase & Record<string, unknown>> = [];
  let turno = 0;
  let indice = 0;
  let mando: Mando;

  function reserva(): number | string | undefined {
    const r = variante.reserva;
    if (!r?.length) return undefined;
    return r[turno++ % r.length];
  }
  const valorDe = (op: Op): number | string | undefined => (op.valor === 'siguiente' ? reserva() : op.valor);

  function reconstruir(): void {
    modelo = crearModelo(variante, R, opciones);
    frames = [modelo.inicial()];
    turno = 0;
    for (const op of variante.guion) frames.push(...modelo.aplicar(frames[frames.length - 1]!, op, valorDe(op)));
  }
  reconstruir();

  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => modelo.alto(a, est),
    dibujar: () => dibujar(indice),
  });

  function dibujar(i: number): void {
    indice = i;
    if (!marco.W()) return;
    marco.alto(modelo.alto(marco.W(), marco.estrecho()));
    const g = marco.capa;
    g.replaceChildren();
    const f = frames[Math.min(i, frames.length - 1)]!;
    modelo.dibujar({ g, W: marco.W(), H: marco.H(), est: marco.estrecho(), R, flecha: marco.flecha }, f);
    // Las estructuras pequeñas (pilas, colas, árboles, tabla hash) se centran; la lista llena su fila.
    if (variante.tipo !== 'array-lista') marco.centrar();
  }

  const zona = document.createElement('div');
  contenedor.append(zona);

  function montarMando(enfocar?: string): void {
    mando?.destruir();
    const controles: Control[] = [];
    if (p.variantes.length > 1) {
      controles.push({
        tipo: 'opciones', id: 'estructura', etiqueta: R('ctl_estructura'),
        opciones: p.variantes.map((x) => ({ id: x.id, etiqueta: x.etiqueta })), valor: variante.id,
        alCambiar(id) { variante = p.variantes.find((x) => x.id === id)!; reconstruir(); montarMando('estructura'); },
      });
    }
    for (const c of modelo.controles ?? []) {
      controles.push({
        tipo: 'opciones', id: c.id, etiqueta: c.etiqueta, opciones: c.opciones, valor: c.valor,
        alCambiar(id) { opciones[c.id] = id; reconstruir(); montarMando(c.id); },
      });
    }
    mando = crearMando(zona, {
      total: () => frames.length,
      ir: dibujar,
      texto: (i) => { const f = frames[Math.min(i, frames.length - 1)]!; return R(f.clave, f.vars); },
      controles,
      intervalo: 1500,
      acciones: (variante.acciones ?? []).map((a) => ({
        etiqueta: a.etiqueta,
        alPulsar() {
          if (frames.length > 150) return;
          const nuevos = modelo.aplicar(frames[frames.length - 1]!, a.op, valorDe(a.op));
          const primero = frames.length;
          frames.push(...nuevos);
          mando.ir(primero);
        },
      })),
    });
    if (enfocar) {
      const grupo = [...zona.querySelectorAll('.vis-parametro')].find((_, k) => k === Math.max(0, controles.findIndex((c) => c.id === enfocar)));
      grupo?.querySelector<HTMLElement>('.vis-opcion[aria-pressed="true"]')?.focus();
    }
  }
  montarMando();
  cerrarPieza(contenedor, p);

  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}


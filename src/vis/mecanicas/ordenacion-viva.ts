/**
 * Mecánica «ordenacion-viva»: diez barras que se ordenan solas o con tu ayuda.
 *
 * El algoritmo es un GENERADOR de eventos (`traza`): elegir pivote, comparar, intercambiar, fijar,
 * copiar a la memoria auxiliar, tomar. El mismo generador anima la máquina y, sin dibujar, simula los
 * tres algoritmos con la misma fila para «Comparar los tres»: el contador del dibujo y el del
 * marcador no pueden discrepar porque cuentan los mismos eventos.
 *
 * Una «unidad» es lo que hace «Siguiente paso»: una partición de quicksort o una fusión de merge sort.
 * Las barras son PERSISTENTES (cada una vive mientras dura la fila y su posición se declara con
 * `colocar`; la transición la hace el CSS). En merge sort las barras del tramo se apagan al copiarse a
 * la fila de memoria auxiliar y reaparecen, en orden, a medida que se toman de allí.
 *
 * Se toca: «Siguiente paso», «Comparar los tres», el modo reto (¿dónde queda el pivote? ¿qué cabeza
 * sale primero?) y, en «tú eliges el pivote», la barra que será pivote.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, onda, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

interface AlgoritmoDef { id: string; etiqueta: string; tipo: 'quick' | 'merge'; pivote?: 'ultimo' | 'mediana' | 'tu' }
interface EntradaDef { id: string; etiqueta: string; valores: number[] }

export interface ParametrosOrdenacionViva extends ParamsBase {
  rotulos: Record<string, string>;
  algoritmos: AlgoritmoDef[];
  entradas: EntradaDef[];
  guion: PasoGuion[];
}

type Ev =
  | { t: 'unidad'; lo: number; hi: number; mid?: number }
  | { t: 'pedir'; lo: number; hi: number }
  | { t: 'mediana'; lo: number; mid: number; hi: number; elegido: number }
  | { t: 'pivote'; i: number; lo: number; hi: number; menores: number }
  | { t: 'cmp'; a: number; b: number; menor?: boolean; front?: number }
  | { t: 'swap'; a: number; b: number }
  | { t: 'fija'; i: number; menores: number; mayores: number }
  | { t: 'suelto'; i: number }
  | { t: 'copia'; lo: number; hi: number }
  | { t: 'toma'; desde: number; a: number };

type Traza = Generator<Ev, void, number | undefined>;

/** El algoritmo, como una secuencia de eventos. Los valores son distintos entre sí. */
function* traza(alg: AlgoritmoDef, vals: number[]): Traza {
  const a = vals.slice();
  const n = a.length;
  if (alg.tipo === 'quick') {
    const pila: Array<[number, number]> = [[0, n - 1]];
    while (pila.length) {
      const [lo, hi] = pila.pop()!;
      yield { t: 'unidad', lo, hi };
      let pi = hi;
      if (alg.pivote === 'mediana' && hi - lo >= 2) {
        const mid = (lo + hi) >> 1;
        pi = [lo, mid, hi].sort((x, y) => a[x]! - a[y]!)[1]!;
        yield { t: 'mediana', lo, mid, hi, elegido: pi };
      } else if (alg.pivote === 'tu') {
        const q = yield { t: 'pedir', lo, hi };
        pi = q != null && q >= lo && q <= hi ? q : hi;
      }
      let menores = 0;
      for (let k = lo; k <= hi; k++) if (a[k]! < a[pi]!) menores++;
      yield { t: 'pivote', i: pi, lo, hi, menores };
      if (pi !== hi) { [a[pi], a[hi]] = [a[hi]!, a[pi]!]; yield { t: 'swap', a: pi, b: hi }; }
      const pv = a[hi]!;
      let i = lo - 1;
      for (let j = lo; j < hi; j++) {
        const menor = a[j]! < pv;
        if (menor) i++;
        yield { t: 'cmp', a: j, b: hi, menor, front: i };
        if (menor && i !== j) { [a[i], a[j]] = [a[j]!, a[i]!]; yield { t: 'swap', a: i, b: j }; }
      }
      const p = i + 1;
      if (p !== hi) { [a[p], a[hi]] = [a[hi]!, a[p]!]; yield { t: 'swap', a: p, b: hi }; }
      yield { t: 'fija', i: p, menores: p - lo, mayores: hi - p };
      for (const [l, h] of [[p + 1, hi], [lo, p - 1]] as const) {
        if (l === h) yield { t: 'suelto', i: l };
        else if (l < h) pila.push([l, h]);
      }
    }
    return;
  }
  const plan: Array<[number, number, number]> = [];
  const dividir = (lo: number, hi: number): void => {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    dividir(lo, mid);
    dividir(mid + 1, hi);
    plan.push([lo, mid, hi]);
  };
  dividir(0, n - 1);
  for (const [lo, mid, hi] of plan) {
    yield { t: 'unidad', lo, hi, mid };
    yield { t: 'copia', lo, hi };
    const aux = a.slice(lo, hi + 1);
    let i = lo;
    let j = mid + 1;
    let k = lo;
    while (i <= mid && j <= hi) {
      yield { t: 'cmp', a: i, b: j };
      if (aux[j - lo]! < aux[i - lo]!) { a[k] = aux[j - lo]!; yield { t: 'toma', desde: j, a: k }; j++; }
      else { a[k] = aux[i - lo]!; yield { t: 'toma', desde: i, a: k }; i++; }
      k++;
    }
    while (i <= mid) { a[k] = aux[i - lo]!; yield { t: 'toma', desde: i, a: k }; i++; k++; }
    while (j <= hi) { a[k] = aux[j - lo]!; yield { t: 'toma', desde: j, a: k }; j++; k++; }
  }
}

/** Corre el algoritmo entero sin dibujar y devuelve lo que costó. */
function simular(alg: AlgoritmoDef, vals: number[]): { c: number; m: number } {
  let c = 0;
  let m = 0;
  const g = traza(alg, vals);
  for (let r = g.next(); !r.done; r = g.next()) {
    const e = r.value;
    if (e.t === 'cmp') c++;
    else if (e.t === 'mediana') c += 3;
    else if (e.t === 'swap' || e.t === 'toma') m++;
  }
  return { c, m };
}

type Espera =
  | { tipo: 'pivote'; lo: number; hi: number }
  | { tipo: 'pos'; lo: number; hi: number; correcta: number; p: number; menores: number }
  | { tipo: 'cabeza'; lo: number; mid: number; correcta: number; v: number };

const ANCHA: CajaDiseno = { ancho: 700, alto: 290 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };

export function crearOrdenacionViva(contenedor: HTMLElement, p: ParametrosOrdenacionViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let alg = p.algoritmos[0]!;
  let ent = p.entradas[0]!;
  let reto = false;
  /** Con el guion, «Terminar» y «Comparar» no se espera a nadie: el pivote de «tú eliges» se toma solo. */
  let auto = false;
  let ritmo = 1;
  const n = (): number => ent.valores.length;
  const maxV = Math.max(...p.entradas.flatMap((e) => e.valores));
  const resultados = new Map<string, { c: number; m: number; fin: boolean }>();
  const clave = (a: string): string => `${ent.id}|${a}`;

  const nuevoEstado = () => ({
    ids: ent.valores.map((_, i) => i),
    fijo: ent.valores.map(() => false),
    oculto: new Set<number>(),
    rango: null as [number, number] | null,
    mitad: null as number | null,
    pivote: -1,
    front: null as number | null,
    trio: null as number[] | null,
    cmp: null as [number, number] | null,
    aux: ent.valores.map(() => null as number | null),
    nAux: 0,
    c: 0, m: 0,
    rastro: [] as string[],
    fin: false,
    gen: traza(alg, ent.valores) as Traza | null,
    buf: null as Ev | null,
    resp: undefined as number | undefined,
    espera: null as Espera | null,
    frase: '',
    previo: '',
  });
  let S = nuevoEstado();

  /* ------------------------------------------------------------ marco y geometría -- */

  let capa: SVGGElement;
  let L: ReturnType<typeof layout>;
  let barras: Array<{ g: SVGGElement; r: SVGRectElement }> = [];
  let gDin: SVGGElement;
  let gAux: SVGGElement;
  let gRastro: SVGGElement;
  let marcaPivote: SVGTextElement;
  let frontera: SVGLineElement;

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, p.algoritmos.map((a) => ({ id: a.id, etiqueta: a.etiqueta, barra: true })));
  // Cuatro medidores con etiqueta y valor largos: el CSS (os-medidores) los reparte en filas de una línea.
  contenedor.querySelector('.vis-medidores')?.classList.add('os-medidores');

  function layout(estrecho: boolean) {
    const N = n();
    if (!estrecho) {
      const step = 56;
      const bw = 40;
      return { estrecho, step, bw, x0: (700 - (N * step - (step - bw))) / 2, base: 150, unit: 100 / maxV, yVal: 168, yCor: 184, yAuxT: 206, yAux: 216, hAux: 22, rastro: { lx: 78, y: 268, x: 168, paso: 40, w: 34 } };
    }
    const step = 33;
    const bw = 28;
    return { estrecho, step, bw, x0: (360 - (N * step - (step - bw))) / 2, base: 190, unit: 130 / maxV, yVal: 208, yCor: 224, yAuxT: 250, yAux: 260, hAux: 22, rastro: { lx: 18, y: 306, x: 18, paso: 36, w: 32, yChips: 336 } };
  }
  const xS = (s: number): number => L.x0 + s * L.step;
  const hBarra = (id: number): number => ent.valores[id]! * L.unit;

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    L = layout(e.estrecho);
    capa = e.g;
    const gFondo = nodo('g');
    const gBarras = nodo('g');
    gDin = nodo('g', { 'pointer-events': 'none' });
    gAux = nodo('g');
    gRastro = nodo('g');
    capa.append(gFondo, gAux, gBarras, gDin, gRastro);
    // La memoria auxiliar: una casilla discontinua por columna.
    for (let s = 0; s < n(); s++) gFondo.append(nodo('rect', { x: xS(s) + (L.bw - (L.bw - 4)) / 2, y: L.yAux, width: L.bw - 4, height: L.hAux, rx: 5, class: 'm-forma m-hueco m-fino m-disc' }));
    gFondo.append(nodo('line', { x1: L.x0 - 8, x2: xS(n() - 1) + L.bw + 8, y1: L.base, y2: L.base, class: 'm-suelo' }));
    barras = ent.valores.map((v, id) => {
      const g = nodo('g', { class: 'm-it' });
      const h = v * L.unit;
      const r = nodo('rect', { x: 0, y: L.base - h, width: L.bw, height: h, rx: 5, class: 'm-forma' });
      // La zona tocable llega hasta el número: sin esto, el hueco entre la barra y su cifra no responde.
      g.append(nodo('rect', { x: -3, y: L.base - h - 3, width: L.bw + 6, height: h + (L.yVal + 11 - L.base) + 3, fill: 'transparent' }));
      g.append(r, nodo('rect', { x: -3, y: L.base - h - 3, width: L.bw + 6, height: h + 6, rx: 7, class: 'm-foco' }));
      texto(g, L.bw / 2, L.yVal, String(v), 'm-txt m-neg m-mono');
      g.addEventListener('click', () => alTocarBarra(id));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); alTocarBarra(id); } });
      gBarras.append(g);
      return { g, r };
    });
    marcaPivote = texto(gDin, 0, 0, R('os_marca_pivote'), 'm-txt m-ac');
    frontera = nodo('line', { class: 'm-linea m-disc' });
    gDin.append(frontera);
    pintar(true);
  }

  /** Con salto o movimiento reducido las piezas se colocan sin transición. */
  const instante = (): void => { svg.classList.toggle('m-instante', motor.rapido || movimientoReducido()); };
  const esp = (ms: number): Promise<void> => motor.dormir(ms * ritmo);

  /* --------------------------------------------------------------- estado → dibujo -- */

  function slotsActivos(): number[] {
    const e = S.espera;
    if (!e) return [];
    if (e.tipo === 'cabeza') return [e.lo, e.mid + 1];
    return Array.from({ length: e.hi - e.lo + 1 }, (_, k) => e.lo + k);
  }

  function claseBarra(s: number, activo: boolean): string {
    const r = S.rango;
    if (S.fin || S.fijo[s]) return 'm-forma m-visto';
    if (activo) return 'm-forma m-tinte m-ac m-enfasis';
    if (S.pivote === s) return 'm-forma m-tinte m-actual';
    if (S.trio?.includes(s)) return 'm-forma m-tinte m-senal';
    if (S.cmp && !S.aux.some((x) => x != null) && (S.cmp[0] === s || S.cmp[1] === s)) return 'm-forma m-tinte m-senal';
    if (r && s >= r[0] && s <= r[1]) {
      if (S.mitad != null) return s <= S.mitad ? 'm-forma m-tinte m-ac' : 'm-forma m-tinte';
      if (S.front != null && s >= r[0] && s <= S.front) return 'm-forma m-tinte m-ac';
      return 'm-forma';
    }
    return r ? 'm-forma m-atenua' : 'm-forma';
  }

  function pintar(recien = false): void {
    const activos = slotsActivos();
    S.ids.forEach((id, s) => {
      const b = barras[id];
      if (!b) return;
      colocar(b.g, xS(s), 0);
      b.g.style.opacity = S.oculto.has(id) ? '0' : '1';
      const act = activos.includes(s);
      b.r.setAttribute('class', claseBarra(s, act));
      b.g.classList.toggle('m-tocable', act);
      if (act) {
        b.g.setAttribute('role', 'button');
        b.g.setAttribute('tabindex', '0');
        b.g.setAttribute('aria-label', R(S.espera?.tipo === 'pivote' ? 'os_aria_pivote' : 'os_aria_reto', { pos: s + 1, v: ent.valores[id]! }));
      } else {
        b.g.removeAttribute('role');
        b.g.removeAttribute('tabindex');
        b.g.removeAttribute('aria-label');
      }
      if (recien) b.g.classList.add('m-sin');
    });
    if (recien) requestAnimationFrame(() => barras.forEach((b) => b.g.classList.remove('m-sin')));

    // El pivote y la frontera entre menores y el resto.
    const piv = S.pivote;
    marcaPivote.setAttribute('visibility', piv >= 0 && !S.fin ? 'visible' : 'hidden');
    if (piv >= 0) {
      marcaPivote.setAttribute('x', String(xS(piv) + L.bw / 2));
      marcaPivote.setAttribute('y', String(L.base - hBarra(S.ids[piv]!) - 12));
    }
    const fr = S.front != null && piv >= 0 && !S.fin;
    frontera.setAttribute('visibility', fr ? 'visible' : 'hidden');
    if (fr) {
      const x = xS(S.front! + 1) - (L.step - L.bw) / 2;
      frontera.setAttribute('x1', String(x));
      frontera.setAttribute('x2', String(x));
      frontera.setAttribute('y1', String(L.base - maxV * L.unit - 6));
      frontera.setAttribute('y2', String(L.base + 4));
    }

    // Los corchetes del tramo (en merge sort, uno por tanda).
    gDin.querySelectorAll('.os-cor').forEach((x) => x.remove());
    if (S.rango && !S.fin) {
      const [lo, hi] = S.rango;
      const cor = (a: number, b: number, ac: boolean): void => {
        const x1 = xS(a);
        const x2 = xS(b) + L.bw;
        gDin.append(nodo('path', { d: `M${x1},${L.yCor - 5} V${L.yCor} H${x2} V${L.yCor - 5}`, class: `m-linea os-cor${ac ? '' : ' m-fino'}`, style: ac ? 'stroke: var(--d-acento)' : '' }));
      };
      if (S.mitad != null) { cor(lo, S.mitad, true); cor(S.mitad + 1, hi, false); } else cor(lo, hi, true);
    }

    // La memoria auxiliar y el rastro.
    gAux.replaceChildren();
    texto(gAux, L.x0, L.yAuxT, R('os_aux', { n: S.nAux }), 'm-txt m-sec', 'start');
    S.aux.forEach((id, col) => {
      if (id == null) return;
      const e = S.cmp && S.cmp[0] === col || S.cmp && S.cmp[1] === col;
      gAux.append(nodo('rect', { x: xS(col) + 2, y: L.yAux, width: L.bw - 4, height: L.hAux, rx: 5, class: `m-forma m-tinte ${e ? 'm-senal' : 'm-ac'}` }));
      texto(gAux, xS(col) + L.bw / 2, L.yAux + L.hAux / 2 + 1, String(ent.valores[id]), 'm-txt m-neg m-mono');
    });
    gRastro.replaceChildren();
    const rs = L.rastro;
    texto(gRastro, rs.lx, rs.y, R(alg.tipo === 'quick' ? 'os_rastro_quick' : 'os_rastro_merge'), 'm-txt m-sec', 'start');
    S.rastro.forEach((v, k) => {
      const x = rs.x + k * rs.paso;
      const y: number = (rs as { yChips?: number }).yChips ?? rs.y;
      gRastro.append(nodo('rect', { x, y: y - 13, width: rs.w, height: 26, rx: 7, class: 'm-forma m-tinte m-ac' }));
      texto(gRastro, x + rs.w / 2, y + 1, v, 'm-txt m-neg m-mono');
    });
    pintarMedidores();
  }

  function pintarMedidores(): void {
    const maxC = (n() * (n() - 1)) / 2;
    for (const a of p.algoritmos) {
      const viva = a.id === alg.id && (S.c > 0 || S.fin);
      const r = viva ? { c: S.c, m: S.m, fin: S.fin } : resultados.get(clave(a.id));
      if (!r) { medidores.poner(a.id, '—', 0, false); continue; }
      medidores.poner(a.id, R(a.tipo === 'merge' ? 'os_valor_merge' : 'os_valor_quick', { c: r.c, m: r.m }), r.c / maxC, r.fin && r.c >= maxC * 0.9);
    }
  }

  /* ------------------------------------------------------------------ el algoritmo -- */

  const tomar = (): IteratorResult<Ev, void> => {
    if (S.buf) { const e = S.buf; S.buf = null; return { done: false, value: e }; }
    const r = S.gen!.next(S.resp);
    S.resp = undefined;
    return r;
  };

  async function aplicar(ev: Ev): Promise<boolean> {
    const val = (slot: number): number => ent.valores[S.ids[slot]!]!;
    switch (ev.t) {
      case 'unidad': {
        S.rango = [ev.lo, ev.hi];
        S.mitad = ev.mid ?? null;
        S.pivote = -1;
        S.front = alg.tipo === 'quick' ? ev.lo - 1 : null;
        S.cmp = null;
        S.trio = null;
        S.frase = '';
        if (ev.mid != null) {
          if (reto && !auto && !motor.rapido && S.espera == null) {
            const va = val(ev.lo);
            const vb = val(ev.mid + 1);
            S.espera = { tipo: 'cabeza', lo: ev.lo, mid: ev.mid, correcta: va < vb ? ev.lo : ev.mid + 1, v: Math.min(va, vb) };
            narrar('os_reto_cab', { a: ev.lo + 1, va, b: ev.mid + 2, vb });
            pintar();
            return true;
          }
          narrar('os_m_une', { a: ev.mid - ev.lo + 1, b: ev.hi - ev.mid, lo: ev.lo + 1, hi: ev.hi + 1, c: S.c });
        }
        pintar();
        return false;
      }
      case 'pedir':
        if (auto || motor.rapido) { S.resp = ev.hi; return false; }
        S.espera = { tipo: 'pivote', lo: ev.lo, hi: ev.hi };
        narrar('os_q_pide', { lo: ev.lo + 1, hi: ev.hi + 1 });
        pintar();
        return true;
      case 'mediana': {
        S.trio = [ev.lo, ev.mid, ev.hi];
        S.c += 3;
        narrar('os_q_mediana', { a: ev.lo + 1, b: ev.mid + 1, c: ev.hi + 1, va: val(ev.lo), vb: val(ev.mid), vc: val(ev.hi), p: val(ev.elegido) });
        pintar();
        await esp(800);
        S.trio = null;
        return false;
      }
      case 'pivote': {
        S.pivote = ev.i;
        S.trio = null;
        if (reto && !auto && !motor.rapido && alg.pivote !== 'tu') {
          S.espera = { tipo: 'pos', lo: ev.lo, hi: ev.hi, correcta: ev.lo + ev.menores, p: val(ev.i), menores: ev.menores };
          narrar('os_reto_pos', { p: val(ev.i) });
          pintar();
          return true;
        }
        narrar('os_q_elige', { lo: ev.lo + 1, hi: ev.hi + 1, p: val(ev.i) });
        pintar();
        await esp(650);
        return false;
      }
      case 'cmp':
        S.cmp = [ev.a, ev.b];
        if (ev.front != null) S.front = ev.front;
        S.c++;
        pintar();
        await esp(alg.tipo === 'quick' ? 200 : 300);
        return false;
      case 'swap': {
        const t = S.ids[ev.a]!;
        S.ids[ev.a] = S.ids[ev.b]!;
        S.ids[ev.b] = t;
        if (S.pivote === ev.a) S.pivote = ev.b;
        else if (S.pivote === ev.b) S.pivote = ev.a;
        S.m++;
        S.cmp = null;
        pintar();
        await esp(430);
        return false;
      }
      case 'fija': {
        const v = val(ev.i);
        S.fijo[ev.i] = true;
        S.pivote = -1;
        S.front = null;
        S.cmp = null;
        S.rastro.push(String(v));
        S.frase = `${S.previo}${S.previo ? ' ' : ''}${R('os_q_parte', { p: v, menores: ev.menores, mayores: ev.mayores, c: S.c })}`;
        S.previo = '';
        mando?.narrar(S.frase);
        void onda(motor, capa, xS(ev.i) + L.bw / 2, L.base - hBarra(S.ids[ev.i]!) / 2, 20, 30).catch(() => undefined);
        pintar();
        await esp(520);
        return false;
      }
      case 'suelto':
        S.fijo[ev.i] = true;
        S.frase += `${S.frase ? ' ' : ''}${R('os_q_solo', { pos: ev.i + 1, v: val(ev.i) })}`;
        mando?.narrar(S.frase);
        pintar();
        await esp(180);
        return false;
      case 'copia':
        for (let s = ev.lo; s <= ev.hi; s++) { S.aux[s] = S.ids[s]!; S.oculto.add(S.ids[s]!); }
        S.nAux = Math.max(S.nAux, ev.hi - ev.lo + 1);
        pintar();
        await esp(520);
        return false;
      case 'toma': {
        const id = S.aux[ev.desde]!;
        S.aux[ev.desde] = null;
        S.ids[ev.a] = id;
        S.oculto.delete(id);
        S.m++;
        S.cmp = null;
        const [lo, hi] = S.rango!;
        if (ev.a === hi) {
          const mid = S.mitad!;
          S.rastro.push(`${mid - lo + 1}+${hi - mid}`);
        }
        pintar();
        await esp(400);
        return false;
      }
    }
  }

  /** Corre la unidad en curso (o la siguiente). Devuelve al esperar una respuesta del usuario. */
  async function unidad(enCurso = false): Promise<void> {
    let primero = !enCurso;
    for (;;) {
      if (!S.gen) return;
      const r = tomar();
      if (r.done) { await terminar(); return; }
      const ev = r.value;
      if (ev.t === 'unidad' && !primero) { S.buf = ev; return; }
      primero = false;
      if (await aplicar(ev)) return;
    }
  }

  async function terminar(): Promise<void> {
    S.gen = null;
    S.fin = true;
    S.rango = null;
    S.mitad = null;
    S.pivote = -1;
    S.front = null;
    S.cmp = null;
    S.aux.fill(null);
    S.oculto.clear();
    resultados.set(clave(alg.id), { c: S.c, m: S.m, fin: true });
    const maxC = (n() * (n() - 1)) / 2;
    const peor = alg.tipo === 'quick' && S.c >= maxC;
    mando?.narrar(alg.tipo === 'quick'
      ? `${R('os_q_fin', { c: S.c, m: S.m })}${peor ? ` ${R('os_peor')}` : ''}`
      : R('os_m_fin', { c: S.c, m: S.m, aux: S.nAux }));
    pintar();
    await esp(300);
  }

  /* ------------------------------------------------------------------ acciones -- */

  async function avanzar(): Promise<void> {
    instante();
    if (S.espera) return;
    if (S.fin) { narrar('os_ya'); return; }
    await unidad();
  }

  async function hastaElFinal(): Promise<void> {
    instante();
    const antes = ritmo;
    const a = auto;
    ritmo = 0.3;
    auto = true;
    try {
      if (S.espera) return;
      while (!S.fin) await unidad();
    } finally { ritmo = antes; auto = a; }
  }

  async function comparar(): Promise<void> {
    for (const a of p.algoritmos) {
      if (a.pivote === 'tu') continue;
      const r = simular(a, ent.valores);
      resultados.set(clave(a.id), { ...r, fin: true });
    }
    pintarMedidores();
    const sel = (id: string): number => resultados.get(clave(id))?.c ?? 0;
    const ids = p.algoritmos.filter((a) => a.pivote !== 'tu').map((a) => sel(a.id));
    const maxC = (n() * (n() - 1)) / 2;
    mando?.narrar(`${R('os_comparar', { a: ids[0]!, b: ids[1]!, c: ids[2]! })}${ids[0]! >= maxC ? ` ${R('os_comparar_peor')}` : ''}`);
  }

  /** El usuario toca una barra: responde a lo que se le preguntaba. */
  function alTocarBarra(id: number): void {
    if (!S.espera) return;
    const slot = S.ids.indexOf(id);
    guion.tocar(() => responder(slot));
  }

  async function responder(slot: number): Promise<void> {
    const e = S.espera;
    if (!e) return;
    if (!slotsActivos().includes(slot)) return;
    instante();
    S.espera = null;
    if (e.tipo === 'pivote') {
      S.resp = slot;
      pintar();
      await unidad(true);
      return;
    }
    const ok = slot === e.correcta;
    if (e.tipo === 'pos') {
      S.previo = R(ok ? 'os_reto_pos_ok' : 'os_reto_pos_fallo', { pos: e.correcta + 1, menores: e.menores, p: e.p });
      mando?.narrar(S.previo);
      if (!ok) {
        const g = barras[S.ids[slot]!]?.r;
        if (g) destello(g, 'm-agitar', 380);
        await motor.dormir(380);
      }
      pintar();
      await motor.dormir(500);
      await unidad(true);
      return;
    }
    // «cabeza»: después de responder se enseña la fusión de siempre.
    const [lo, hi] = S.rango!;
    mando?.narrar(`${R(ok ? 'os_reto_cab_ok' : 'os_reto_cab_fallo', { v: e.v })} ${R('os_m_une', { a: e.mid - lo + 1, b: hi - e.mid, lo: lo + 1, hi: hi + 1, c: S.c })}`);
    pintar();
    await motor.dormir(700);
    await unidad(true);
  }

  /* ----------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    S = nuevoEstado();
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: () => p.guion,
    mando: () => mando,
    acciones: {
      intro: async () => {
        narrar(alg.tipo === 'merge' ? 'os_m_inicio' : alg.pivote === 'tu' ? 'os_q_inicio_tu' : 'os_q_inicio', { n: n() });
      },
      // En el guion nadie adivina ni elige: el reto y el pivote propio son del usuario.
      avanzar: async () => { const r = reto; reto = false; const a = auto; auto = true; try { await avanzar(); } finally { reto = r; auto = a; } },
      terminar: hastaElFinal,
      comparar,
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'algoritmo', etiqueta: R('os_ctl_algoritmo'), valor: alg.id, envolver: true,
      opciones: p.algoritmos.map((a) => ({ id: a.id, etiqueta: a.etiqueta })),
      alCambiar(v) { alg = p.algoritmos.find((a) => a.id === v)!; },
    },
    {
      tipo: 'opciones', id: 'entrada', etiqueta: R('os_ctl_entrada'), valor: ent.id, envolver: true,
      opciones: p.entradas.map((e) => ({ id: e.id, etiqueta: e.etiqueta })),
      alCambiar(v) { ent = p.entradas.find((e) => e.id === v)!; resultados.clear(); },
    },
  ];

  mando = crearMando(contenedor, {
    total: () => p.guion.length,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 2200,
    acciones: [
      { id: 'avanzar', etiqueta: R('os_btn_avanzar'), icono: 'paso', alPulsar: () => guion.tocar(avanzar) },
      { id: 'comparar', etiqueta: R('os_btn_comparar'), alPulsar: () => guion.tocar(comparar) },
      {
        id: 'reto', etiqueta: R('os_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(async () => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          narrar(reto ? 'os_reto_on' : 'os_reto_off');
          // Si se apaga a mitad de una pregunta, la unidad sigue sola.
          if (!reto && S.espera && S.espera.tipo !== 'pivote') { S.espera = null; pintar(); await unidad(true); }
        }),
      },
    ],
  });
  mando.boton('reto')?.setAttribute('aria-pressed', 'false');

  cerrarPieza(contenedor, p);
  dibujar();

  return {
    destruir(): void {
      motor.destruir();
      marco.destruir();
      medidores.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}

/**
 * Mecánica «arboles-vivos»: árbol de búsqueda, heap de mínimos y trie, con nodos que viven y se mueven.
 *
 * Tres vistas con la misma idea: la estructura es un conjunto de nodos persistentes, y cada operación los
 * recoloca (se deslizan a su sitio nuevo) en vez de redibujarlos.
 *   · Árbol de búsqueda: una ficha baja desde la raíz comparando en cada nodo; el nodo nuevo cuelga donde
 *     acaba el camino. Insertar en orden lo degenera en una lista: se ve y se mide.
 *   · Heap: el valor entra por el último hueco y SUBE intercambiándose con su padre; al extraer, el último
 *     ocupa la raíz y BAJA con su hijo menor. Debajo, el mismo heap como array.
 *   · Trie: las palabras comparten camino; tocar un nodo enseña las palabras que cuelgan de ese prefijo.
 * En modo reto la máquina se detiene en cada decisión (¿izquierda o derecha?, ¿sube?, ¿dónde acaba el
 * prefijo?) y espera la respuesta del usuario antes de seguir.
 *
 * Pieza propia: las tres comparten el esqueleto de nodos y aristas, pero cada una tiene una regla que
 * mover distinta; un `estructura-viva` genérico solo podía redibujar fotogramas.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, rotularBoton, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { ancho, cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosArbolesVivos extends ParamsBase {
  rotulos: Record<string, string>;
  bst: { inicial: number[]; reserva: number[]; ordenados: number[]; ausente: number };
  heap: { inicial: number[]; reserva: number[] };
  trie: { inicial: string[]; reserva: string[]; prefijos: string[] };
  guiones: { bst: PasoGuion[]; heap: PasoGuion[]; trie: PasoGuion[] };
}

type Vista = 'bst' | 'heap' | 'trie';
type Marca = 'actual' | 'camino' | 'hallado' | 'rama';
interface Punto { x: number; y: number }
interface NB { v: number; i: NB | null; d: NB | null }
interface TN { id: string; ch: string; fin: boolean; hijos: TN[] }
interface ItemH { id: string; v: number }
interface NV { g: SVGGElement; c: SVGCircleElement; t: SVGTextElement; anillo: SVGCircleElement | null; x: number; y: number }
interface Disp { pos: Map<string, Punto>; aristas: Array<[string, string]>; etiqueta: Map<string, string>; fin: Set<string> }
interface Respuesta { id: string; etiqueta: string }
type PendBst = { tipo: 'bst'; v: number; en: NB; ruta: number[]; comps: number };
type Pend =
  | PendBst
  | { tipo: 'hup'; i: number; pa: number }
  | { tipo: 'hdown'; i: number; izq: number; der: number }
  | { tipo: 'trie'; pref: string };

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };
const TACTIL_PX = 25.5;
const R_NODO = 16;
const MAX_BST = 10;
const MAX_HEAP = 11;
const MAX_NIVELES_HEAP = 4;

export function crearArbolesVivos(contenedor: HTMLElement, p: ParametrosArbolesVivos): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  /** Lo que se dice antes de la siguiente narración (el veredicto de una respuesta del reto). */
  let previo = '';
  const narrar = (clave: string, vars?: Record<string, string | number>): void => {
    mando?.narrar(previo + R(clave, vars));
    previo = '';
  };

  let vista: Vista = 'bst';
  let reto = false;
  let ordenados = false;

  /* -------------------------------------------------------------- las estructuras -- */

  const insertarBst = (raiz: NB | null, v: number): NB => {
    if (!raiz) return { v, i: null, d: null };
    if (v < raiz.v) raiz.i = insertarBst(raiz.i, v); else if (v > raiz.v) raiz.d = insertarBst(raiz.d, v);
    return raiz;
  };
  const buscaTrie = (raiz: TN, w: string): TN | null => {
    let n: TN | null = raiz;
    for (const ch of w) { n = n.hijos.find((h) => h.ch === ch) ?? null; if (!n) return null; }
    return n;
  };
  const anadirTrie = (raiz: TN, w: string): { nuevos: number; reusa: number } => {
    let n = raiz;
    let nuevos = 0;
    let reusa = 0;
    for (const ch of w) {
      let h = n.hijos.find((x) => x.ch === ch);
      if (h) reusa++;
      else { h = { id: `${n.id}${ch}`, ch, fin: false, hijos: [] }; n.hijos.push(h); n.hijos.sort((a, b) => a.ch.localeCompare(b.ch)); nuevos++; }
      n = h;
    }
    n.fin = true;
    return { nuevos, reusa };
  };
  const palabrasDe = (n: TN, pref: string): string[] => [...(n.fin ? [pref] : []), ...n.hijos.flatMap((h) => palabrasDe(h, pref + h.ch))];

  const nuevoEstado = () => {
    let uid = 0;
    let raiz: NB | null = null;
    for (const v of p.bst.inicial) raiz = insertarBst(raiz, v);
    const trie: TN = { id: 't', ch: '', fin: false, hijos: [] };
    for (const w of p.trie.inicial) anadirTrie(trie, w);
    return {
      raiz, bstRes: 0, bstOrd: 0,
      heap: p.heap.inicial.map((v): ItemH => ({ id: `h${uid++}`, v })), heapRes: 0, heapInicio: 0, extraidos: [] as number[], uid,
      trie, trieRes: 0, prefRes: 0, sugerencias: null as string[] | null,
      comps: -1, swaps: 0,
      pend: null as Pend | null,
      marcas: new Map<string, Marca>(),
    };
  };
  let S = nuevoEstado();

  const bstLista = (): Array<{ v: number; prof: number; padre: number | null }> => {
    const out: Array<{ v: number; prof: number; padre: number | null }> = [];
    const rec = (n: NB | null, prof: number, padre: number | null): void => {
      if (!n) return;
      rec(n.i, prof + 1, n.v);
      out.push({ v: n.v, prof, padre });
      rec(n.d, prof + 1, n.v);
    };
    rec(S.raiz, 0, null);
    return out;
  };
  const bstAltura = (): number => bstLista().reduce((a, x) => Math.max(a, x.prof + 1), 0);
  const nodosTrie = (n: TN): number => 1 + n.hijos.reduce((a, h) => a + nodosTrie(h), 0);

  /* ------------------------------------------------------------ marco y geometría -- */

  let svg: SVGSVGElement;
  let capa: SVGGElement;
  let s = 1;
  let L: ReturnType<typeof layout>;
  const nv = new Map<string, NV>();
  const aristas: Array<{ a: string; b: string; el: SVGLineElement }> = [];
  const celdas = new Map<string, SVGGElement>();

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  svg = marco.svg;
  const medBst: Medidores = crearMedidores(contenedor, [
    { id: 'nodos', etiqueta: R('ar_m_nodos') },
    { id: 'altura', etiqueta: R('ar_m_altura') },
    { id: 'comps', etiqueta: R('ar_m_comps') },
  ]);
  const filaBst = contenedor.lastElementChild as HTMLElement | null;
  const medHeap: Medidores = crearMedidores(contenedor, [
    { id: 'comps', etiqueta: R('ar_m_comps') },
    { id: 'cambios', etiqueta: R('ar_m_cambios') },
    { id: 'niveles', etiqueta: R('ar_m_niveles') },
  ]);
  const filaHeap = contenedor.lastElementChild as HTMLElement | null;
  const medTrie: Medidores = crearMedidores(contenedor, [
    { id: 'palabras', etiqueta: R('ar_m_palabras') },
    { id: 'letras', etiqueta: R('ar_m_letras') },
    { id: 'ahorro', etiqueta: R('ar_m_ahorro') },
  ]);
  const filaTrie = contenedor.lastElementChild as HTMLElement | null;

  function layout(estrecho: boolean, escala: number) {
    const th = Math.max(28, Math.ceil(TACTIL_PX / escala));
    if (!estrecho) {
      return {
        estrecho, th, D: ANCHA,
        tile: { x: 16, y: 48, w: 96, h: 46 },
        area: { x0: 150, x1: 684, y0: 34, y1: vista === 'heap' ? 184 : vista === 'trie' ? 238 : 252 },
        celdas: { x0: 150, y: 214, h: 30 },
        extra: { x: 150, y: 284 },
        chips: { x: 150, y: 280 },
      };
    }
    return {
      estrecho, th, D: ESTRECHA,
      tile: { x: 8, y: 28, w: 92, h: 46 },
      area: { x0: 12, x1: 348, y0: 104, y1: vista === 'heap' ? 232 : vista === 'trie' ? 296 : 316 },
      celdas: { x0: 12, y: 266, h: 30 },
      extra: { x: 12, y: 338 },
      chips: { x: 12, y: 336 },
    };
  }

  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();
  const instante = (): void => { svg.classList.toggle('m-instante', instanteAhora()); };

  let gArist: SVGGElement;
  let gNod: SVGGElement;
  let gFicha: SVGGElement;
  let gUI: SVGGElement;
  let gCel: SVGGElement;
  let gEtq: SVGGElement;
  let txtSig: SVGTextElement;
  let gTile: SVGGElement;
  let gResp: SVGGElement;
  let gExtra: SVGGElement;

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    s = e.s;
    L = layout(e.estrecho, s);
    capa = e.g;
    nv.clear();
    aristas.length = 0;
    celdas.clear();
    gArist = nodo('g');
    gNod = nodo('g');
    gCel = nodo('g');
    gEtq = nodo('g', { 'pointer-events': 'none' });
    gFicha = nodo('g', { 'pointer-events': 'none' });
    gUI = nodo('g');
    gResp = nodo('g');
    gExtra = nodo('g');
    capa.append(gUI, gArist, gNod, gCel, gEtq, gFicha, gResp, gExtra);
    // La casilla «siguiente»: lo que se toca para insertar.
    const T = L.tile;
    texto(gUI, T.x + T.w / 2, T.y - 14, R('ar_siguiente'), 'm-txt m-tit');
    gTile = nodo('g', { 'data-id': 'siguiente' });
    gTile.append(nodo('rect', { x: T.x - 4, y: T.y - 4, width: T.w + 8, height: T.h + 8, fill: 'transparent' }));
    gTile.append(nodo('rect', { x: T.x, y: T.y, width: T.w, height: T.h, rx: 10, class: 'm-forma m-tinte m-ac m-enfasis' }));
    gTile.append(nodo('rect', { x: T.x - 4, y: T.y - 4, width: T.w + 8, height: T.h + 8, rx: 13, class: 'm-foco' }));
    txtSig = texto(gTile, T.x + T.w / 2, T.y + T.h / 2 + 1, '', 'm-txt m-neg m-mono');
    tocable(gTile, '', () => guion.tocar(insertar));
    gUI.append(gTile);
    if (vista === 'heap') {
      const C = L.celdas;
      const cw = Math.min(46, (L.D.ancho - C.x0 - 8) / MAX_HEAP);
      for (let k = 0; k < MAX_HEAP; k++) {
        gUI.append(nodo('rect', { x: C.x0 + k * cw + 1, y: C.y, width: cw - 2, height: C.h, rx: 6, class: 'm-forma m-hueco m-fino m-disc' }));
        texto(gUI, C.x0 + k * cw + cw / 2, C.y + C.h + 11, String(k), 'm-txt m-sec m-mono');
      }
      texto(gUI, C.x0, C.y - 12, R('ar_h_array'), 'm-txt m-tit', 'start');
    }
    void aplicar(true);
  }

  /* -------------------------------------------------------------------- disposición -- */

  const area = () => L.area;

  function dispBst(): Disp {
    const A = area();
    const lista = bstLista();
    const n = Math.max(lista.length, 1);
    const dx = Math.min(54, (A.x1 - A.x0) / n);
    const x0 = A.x0 + (A.x1 - A.x0 - dx * n) / 2;
    const prof = lista.reduce((a, x) => Math.max(a, x.prof), 0);
    const pitch = Math.min(54, (A.y1 - A.y0 - 2 * R_NODO) / Math.max(prof, 2));
    const D: Disp = { pos: new Map(), aristas: [], etiqueta: new Map(), fin: new Set() };
    lista.forEach((x, k) => {
      const id = `b${x.v}`;
      D.pos.set(id, { x: x0 + (k + 0.5) * dx, y: A.y0 + R_NODO + x.prof * pitch });
      D.etiqueta.set(id, String(x.v));
      if (x.padre !== null) D.aristas.push([`b${x.padre}`, id]);
    });
    return D;
  }

  function posHeap(i: number): Punto {
    const A = area();
    const nivel = Math.floor(Math.log2(i + 1));
    const k = i + 1 - 2 ** nivel;
    const pitch = (A.y1 - A.y0 - 2 * R_NODO) / (MAX_NIVELES_HEAP - 1);
    return { x: A.x0 + ((k + 0.5) / 2 ** nivel) * (A.x1 - A.x0), y: A.y0 + R_NODO + nivel * pitch };
  }

  function dispHeap(): Disp {
    const D: Disp = { pos: new Map(), aristas: [], etiqueta: new Map(), fin: new Set() };
    S.heap.forEach((it, i) => {
      D.pos.set(it.id, posHeap(i));
      D.etiqueta.set(it.id, String(it.v));
      if (i > 0) D.aristas.push([S.heap[(i - 1) >> 1]!.id, it.id]);
    });
    return D;
  }

  function dispTrie(): Disp {
    const A = area();
    const D: Disp = { pos: new Map(), aristas: [], etiqueta: new Map(), fin: new Set() };
    const hojas = (n: TN): number => (n.hijos.length ? n.hijos.reduce((a, h) => a + hojas(h), 0) : 1);
    const total = hojas(S.trie);
    const dx = Math.min(58, (A.x1 - A.x0) / total);
    const x0 = A.x0 + (A.x1 - A.x0 - dx * total) / 2;
    let prof = 0;
    const alt = (n: TN, d: number): void => { prof = Math.max(prof, d); n.hijos.forEach((h) => alt(h, d + 1)); };
    alt(S.trie, 0);
    const pitch = Math.min(50, (A.y1 - A.y0 - 2 * R_NODO) / Math.max(prof, 2));
    let col = 0;
    const colocarN = (n: TN, d: number): number => {
      let x: number;
      if (!n.hijos.length) x = x0 + (col++ + 0.5) * dx;
      else { const xs = n.hijos.map((h) => colocarN(h, d + 1)); x = (xs[0]! + xs[xs.length - 1]!) / 2; }
      D.pos.set(n.id, { x, y: A.y0 + R_NODO + d * pitch });
      D.etiqueta.set(n.id, n.id === 't' ? '·' : n.ch);
      if (n.fin) D.fin.add(n.id);
      n.hijos.forEach((h) => D.aristas.push([n.id, h.id]));
      return x;
    };
    colocarN(S.trie, 0);
    return D;
  }

  const disp = (): Disp => (vista === 'bst' ? dispBst() : vista === 'heap' ? dispHeap() : dispTrie());

  /* --------------------------------------------------------------- nodos y aristas -- */

  function crearNV(id: string, etiqueta: string, q: Punto, fin: boolean): NV {
    const g = nodo('g', { 'data-id': id });
    const anillo = fin ? nodo('circle', { cx: 0, cy: 0, r: R_NODO + 5, class: 'm-forma m-hueco m-ac' }) : null;
    if (anillo) g.append(anillo);
    const c = nodo('circle', { cx: 0, cy: 0, r: R_NODO, class: 'm-forma' });
    g.append(c, nodo('circle', { cx: 0, cy: 0, r: R_NODO + 4, class: 'm-foco' }));
    const t = texto(g, 0, 1, etiqueta, 'm-txt m-neg m-mono');
    if (vista === 'bst') tocable(g, R('ar_aria_nodo', { v: etiqueta }), () => guion.tocar(() => buscarBst(Number(etiqueta))));
    else if (vista === 'trie') tocable(g, '', () => guion.tocar(() => tocaTrie(id)));
    else {
      const activar = (): void => { if (S.heap[0]?.id === id) guion.tocar(extraerHeap); };
      g.addEventListener('click', activar);
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); activar(); } });
    }
    gNod.append(g);
    const n: NV = { g, c, t, anillo, x: q.x, y: q.y };
    g.setAttribute('transform', `translate(${q.x},${q.y})`);
    nv.set(id, n);
    return n;
  }

  function lineas(): void {
    for (const a of aristas) {
      const p1 = nv.get(a.a);
      const p2 = nv.get(a.b);
      if (!p1 || !p2) continue;
      a.el.setAttribute('x1', String(p1.x)); a.el.setAttribute('y1', String(p1.y));
      a.el.setAttribute('x2', String(p2.x)); a.el.setAttribute('y2', String(p2.y));
    }
  }

  function ponerNV(n: NV, q: Punto): void {
    n.x = q.x; n.y = q.y;
    n.g.setAttribute('transform', `translate(${q.x},${q.y})`);
  }

  /** Sincroniza el dibujo con el estado: crea los nodos nuevos (nacen en su padre), quita los que sobran y desliza todos a su sitio. */
  async function aplicar(salto: boolean): Promise<void> {
    const D = disp();
    for (const [id, n] of [...nv]) if (!D.pos.has(id)) { n.g.remove(); nv.delete(id); }
    const padreDe = new Map(D.aristas.map(([a, b]) => [b, a] as const));
    const nacidos: string[] = [];
    for (const [id, q] of D.pos) {
      if (nv.has(id)) continue;
      const pd = padreDe.get(id);
      const origen = !salto && pd && nv.get(pd) ? { x: nv.get(pd)!.x, y: nv.get(pd)!.y } : q;
      crearNV(id, D.etiqueta.get(id)!, origen, D.fin.has(id));
      nacidos.push(id);
    }
    // El anillo de «aquí acaba una palabra» puede aparecer en un nodo que ya existía.
    for (const [id, n] of nv) {
      const quiere = D.fin.has(id);
      if (quiere && !n.anillo) { n.anillo = nodo('circle', { cx: 0, cy: 0, r: R_NODO + 5, class: 'm-forma m-hueco m-ac' }); n.g.prepend(n.anillo); }
      if (!quiere && n.anillo) { n.anillo.remove(); n.anillo = null; }
    }
    // Aristas: las que faltan se crean, las que sobran se quitan.
    for (let k = aristas.length - 1; k >= 0; k--) {
      const a = aristas[k]!;
      if (!D.aristas.some(([x, y]) => x === a.a && y === a.b)) { a.el.remove(); aristas.splice(k, 1); }
    }
    for (const [a, b] of D.aristas) {
      if (aristas.some((x) => x.a === a && x.b === b)) continue;
      const el = nodo('line', { class: 'm-linea' });
      gArist.append(el);
      aristas.push({ a, b, el });
    }
    lineas();
    sincronizarCeldas(salto);
    pintar();
    if (!salto) {
      const desde = new Map([...nv].map(([id, n]) => [id, { x: n.x, y: n.y }] as const));
      await motor.tween(420, (t) => {
        for (const [id, q] of D.pos) {
          const d = desde.get(id);
          const n = nv.get(id);
          if (d && n) ponerNV(n, { x: d.x + (q.x - d.x) * t, y: d.y + (q.y - d.y) * t });
        }
        lineas();
        etiquetaRaiz();
      });
    }
    for (const [id, q] of D.pos) { const n = nv.get(id); if (n) ponerNV(n, q); }
    lineas();
    etiquetaRaiz();
    for (const id of nacidos) { const n = nv.get(id); if (n) destello(n.c, 'm-rebote'); }
  }

  function etiquetaRaiz(): void {
    gEtq.replaceChildren();
    if (vista !== 'heap' || !S.heap.length) return;
    const r = nv.get(S.heap[0]!.id);
    if (r) texto(gEtq, r.x, r.y - R_NODO - 11, R('ar_h_minimo'), 'm-txt m-ac');
  }

  function sincronizarCeldas(salto: boolean): void {
    if (vista !== 'heap') { gCel.replaceChildren(); celdas.clear(); return; }
    const C = L.celdas;
    const cw = Math.min(46, (L.D.ancho - C.x0 - 8) / MAX_HEAP);
    for (const [id, g] of [...celdas]) if (!S.heap.some((x) => x.id === id)) { g.remove(); celdas.delete(id); }
    S.heap.forEach((it, k) => {
      let g = celdas.get(it.id);
      if (!g) {
        g = nodo('g', { class: `m-it${salto ? ' m-sin' : ''}`, 'pointer-events': 'none' });
        g.append(nodo('rect', { x: 0, y: 0, width: cw - 2, height: C.h, rx: 6, class: 'm-forma' }));
        texto(g, (cw - 2) / 2, C.h / 2 + 1, String(it.v), 'm-txt m-neg m-mono');
        colocar(g, C.x0 + k * cw + 1, C.y);
        gCel.append(g);
        celdas.set(it.id, g);
        if (salto && !instanteAhora()) { const gg = g; requestAnimationFrame(() => gg.classList.remove('m-sin')); }
      }
      colocar(g, C.x0 + k * cw + 1, C.y);
    });
  }

  /** Repinta lo que sale del estado: marcas, casilla siguiente, respuestas del reto, medidores y rótulos de acceso. */
  function pintar(): void {
    const marca = (id: string): Marca | undefined => S.marcas.get(id);
    const clases = (m: Marca | undefined, raiz: boolean): { c: string; lleno: boolean } => {
      if (m === 'hallado' || m === 'rama') return { c: 'm-forma m-visto', lleno: true };
      if (m === 'actual') return { c: 'm-forma m-tinte m-ac m-actual', lleno: false };
      if (m === 'camino') return { c: 'm-forma m-tinte m-ac', lleno: false };
      return { c: raiz ? 'm-forma m-tinte m-ac m-enfasis' : 'm-forma', lleno: false };
    };
    const raizHeap = vista === 'heap' ? S.heap[0]?.id : undefined;
    for (const [id, n] of nv) {
      const k = clases(marca(id), id === raizHeap);
      n.c.setAttribute('class', k.c);
      n.t.setAttribute('class', `m-txt m-neg m-mono${k.lleno ? ' m-sobre' : ''}`);
      if (vista === 'trie') {
        const pref = id === 't' ? '' : id.slice(1);
        n.g.setAttribute('aria-label', S.pend?.tipo === 'trie' ? R('ar_aria_letra_reto', { l: n.t.textContent ?? '' }) : pref ? R('ar_aria_letra', { l: n.t.textContent ?? '', p: pref }) : R('ar_aria_raiz'));
        n.g.setAttribute('tabindex', S.pend && S.pend.tipo !== 'trie' ? '-1' : '0');
      } else if (vista === 'bst') n.g.setAttribute('tabindex', S.pend ? '-1' : '0');
      if (vista === 'heap') {
        const esRaiz = id === raizHeap && !S.pend;
        n.g.classList.toggle('m-tocable', esRaiz);
        if (esRaiz) { n.g.setAttribute('role', 'button'); n.g.setAttribute('tabindex', '0'); n.g.setAttribute('aria-label', R('ar_aria_raiz_h', { v: n.t.textContent ?? '' })); } else { n.g.removeAttribute('role'); n.g.removeAttribute('tabindex'); n.g.removeAttribute('aria-label'); }
      }
    }
    for (const [id, g] of celdas) {
      const k = clases(marca(id), id === raizHeap);
      g.firstElementChild?.setAttribute('class', k.c);
      g.lastElementChild?.setAttribute('class', `m-txt m-neg m-mono${k.lleno ? ' m-sobre' : ''}`);
    }
    // La casilla siguiente.
    const sig = siguiente();
    txtSig.textContent = sig === undefined ? R('ar_sin_mas_rotulo') : String(sig);
    gTile.setAttribute('aria-label', sig === undefined ? R('ar_aria_sin_mas') : R(vista === 'trie' ? 'ar_aria_siguiente_p' : 'ar_aria_siguiente_n', { v: String(sig) }));
    gTile.setAttribute('opacity', sig !== undefined && !S.pend ? '1' : '0.45');
    pintarRespuestas();
    pintarExtra();
    // Medidores.
    if (vista === 'bst') {
      const n = bstLista().length;
      const h = bstAltura();
      medBst.poner('nodos', String(n));
      medBst.poner('altura', String(h), undefined, n >= 5 && h >= n - 1);
      medBst.poner('comps', S.comps < 0 ? '—' : String(S.comps));
    } else if (vista === 'heap') {
      medHeap.poner('comps', S.comps < 0 ? '—' : String(S.comps));
      medHeap.poner('cambios', String(S.swaps));
      medHeap.poner('niveles', String(S.heap.length ? Math.floor(Math.log2(S.heap.length)) + 1 : 0));
    } else {
      const pal = palabrasDe(S.trie, '');
      const letras = pal.reduce((a, w) => a + w.length, 0);
      const nn = nodosTrie(S.trie) - 1;
      medTrie.poner('palabras', String(pal.length));
      medTrie.poner('letras', String(nn));
      medTrie.poner('ahorro', String(letras - nn));
    }
  }

  const siguiente = (): number | string | undefined =>
    vista === 'bst' ? (ordenados ? p.bst.ordenados[S.bstOrd] : p.bst.reserva[S.bstRes])
      : vista === 'heap' ? p.heap.reserva[S.heapRes] : p.trie.reserva[S.trieRes];

  function pintarExtra(): void {
    gExtra.replaceChildren();
    if (vista === 'heap') {
      const E = L.extra;
      texto(gExtra, E.x, E.y, `${R('ar_h_extraidos')} ${S.extraidos.length ? S.extraidos.join(' · ') : R('ar_ninguno')}`, 'm-txt m-sec', 'start');
    } else if (vista === 'trie' && S.sugerencias) {
      const C = L.chips;
      let x = C.x;
      texto(gExtra, x, C.y, R('ar_t_sugerencias'), 'm-txt m-sec', 'start');
      x += ancho(R('ar_t_sugerencias'), 15 / s, 600) + 10;
      if (!S.sugerencias.length) texto(gExtra, x, C.y, R('ar_ninguno'), 'm-txt m-sec', 'start');
      for (const w of S.sugerencias) {
        const ancho = 14 + w.length * 9.4;
        if (x + ancho > L.D.ancho - 6) { texto(gExtra, x, C.y, '…', 'm-txt m-sec', 'start'); break; }
        gExtra.append(nodo('rect', { x, y: C.y - 12, width: ancho, height: 24, rx: 12, class: 'm-forma m-tinte m-ac m-fino' }));
        texto(gExtra, x + ancho / 2, C.y + 1, w, 'm-txt m-neg m-mono');
        x += ancho + 6;
      }
    }
  }

  function respuestasPend(): Respuesta[] {
    const q = S.pend;
    if (!q) return [];
    if (q.tipo === 'bst') return [{ id: 'i', etiqueta: R('ar_r_i') }, { id: 'd', etiqueta: R('ar_r_d') }];
    if (q.tipo === 'hup') return [{ id: 'sube', etiqueta: R('ar_r_sube') }, { id: 'queda', etiqueta: R('ar_r_queda') }];
    if (q.tipo === 'hdown') return [{ id: 'izq', etiqueta: R('ar_r_izq') }, { id: 'der', etiqueta: R('ar_r_der') }, { id: 'queda', etiqueta: R('ar_r_queda') }];
    return [];
  }

  function pintarRespuestas(): void {
    gResp.replaceChildren();
    const rs = respuestasPend();
    if (!rs.length) return;
    const T = L.tile;
    const th = L.th;
    rs.forEach((r, k) => {
      let x: number; let y: number; let w: number;
      if (!L.estrecho) { x = T.x; w = T.w; y = T.y + T.h + 18 + k * (th + 8); } else {
        const x0 = T.x + T.w + 10;
        w = (L.D.ancho - 8 - x0 - 4 * (rs.length - 1)) / rs.length;
        x = x0 + k * (w + 4); y = T.y + (T.h - th) / 2;
      }
      const g = nodo('g', { class: 'm-reto' });
      g.append(nodo('rect', { x, y, width: w, height: th, rx: 9, class: 'm-forma m-tinte m-ac' }));
      g.append(nodo('rect', { x: x - 3, y: y - 3, width: w + 6, height: th + 6, rx: 12, class: 'm-foco' }));
      texto(g, x + w / 2, y + th / 2 + 1, r.etiqueta, 'm-txt m-neg');
      tocable(g, r.etiqueta, () => guion.tocar(() => responder(r.id)));
      gResp.append(g);
    });
  }

  /* ------------------------------------------------------------------- la ficha -- */

  let ficha: SVGGElement | null = null;
  function ponerFicha(v: number | string, q: Punto): SVGGElement {
    ficha?.remove();
    const g = nodo('g');
    g.append(nodo('circle', { cx: 0, cy: 0, r: R_NODO - 2, class: 'm-forma m-senal' }));
    texto(g, 0, 1, String(v), 'm-txt m-neg m-mono');
    g.setAttribute('transform', `translate(${q.x},${q.y})`);
    gFicha.append(g);
    ficha = g;
    return g;
  }
  async function moverFicha(a: Punto, b: Punto): Promise<void> {
    const g = ficha;
    if (!g) return;
    await motor.tween(460, (t) => g.setAttribute('transform', `translate(${a.x + (b.x - a.x) * t},${a.y + (b.y - a.y) * t})`));
  }
  const quitarFicha = (): void => { ficha?.remove(); ficha = null; };
  const posDe = (id: string): Punto => { const n = nv.get(id); return n ? { x: n.x, y: n.y } : { x: 0, y: 0 }; };
  const limpiar = (): void => { S.marcas.clear(); };

  /* ==================================================================== ÁRBOL ==== */

  /** Hueco donde colgaría una clave que no está, bajo el nodo en que acaba el camino. */
  function huecoDe(padre: NB, izq: boolean): Punto {
    const q = posDe(`b${padre.v}`);
    return { x: q.x + (izq ? -1 : 1) * 26, y: q.y + 44 };
  }

  async function insertar(): Promise<void> {
    if (S.pend) return;
    instante();
    if (vista === 'bst') await insertarBstOp(undefined);
    else if (vista === 'heap') await insertarHeap(undefined);
    else await insertarTrie(undefined);
  }

  async function insertarBstOp(arg: number | undefined): Promise<void> {
    const v = arg ?? (ordenados ? p.bst.ordenados[S.bstOrd] : p.bst.reserva[S.bstRes]);
    if (v === undefined) { narrar('ar_sin_mas'); return; }
    if (bstLista().length >= MAX_BST) { narrar('ar_b_lleno', { max: MAX_BST }); return; }
    if (arg === undefined) { if (ordenados) S.bstOrd++; else S.bstRes++; }
    limpiar();
    if (!S.raiz) {
      S.raiz = { v, i: null, d: null };
      S.comps = 0;
      await aplicar(false);
      narrar('ar_b_raiz', { v });
      return;
    }
    const q: PendBst = { tipo: 'bst', v, en: S.raiz, ruta: [], comps: 0 };
    const r0 = posDe(`b${S.raiz.v}`);
    ponerFicha(v, { x: r0.x, y: r0.y - 40 });
    if (reto && !motor.rapido) {
      S.pend = q;
      S.marcas.set(`b${S.raiz.v}`, 'actual');
      pintar();
      narrar('ar_b_reto_pregunta', { v, n: S.raiz.v });
      return;
    }
    await seguirBst(q, undefined);
  }

  /** Baja por el árbol desde `q.en`. Con reto se detiene en cada nodo hasta que el usuario responde. */
  async function seguirBst(q: PendBst, resp: 'i' | 'd' | undefined): Promise<void> {
    for (;;) {
      const n = q.en;
      const idN = `b${n.v}`;
      if (q.v === n.v) { // ya estaba
        limpiar(); S.marcas.set(idN, 'hallado'); S.comps = q.comps + 1; quitarFicha(); pintar();
        narrar('ar_b_dup', { v: q.v });
        return;
      }
      const izq = q.v < n.v;
      const lado = R(izq ? 'ar_lado_i' : 'ar_lado_d');
      const cmp = R(izq ? 'ar_cmp_menor' : 'ar_cmp_mayor');
      q.comps++;
      S.marcas.set(idN, 'actual');
      await moverFicha(posFicha(), { x: posDe(idN).x, y: posDe(idN).y - R_NODO - 14 });
      pintar();
      if (resp === undefined && reto && !motor.rapido) {
        q.comps--;
        S.pend = q;
        pintar();
        narrar('ar_b_reto_pregunta', { v: q.v, n: n.v });
        return;
      }
      if (resp !== undefined) {
        const ok = (resp === 'i') === izq;
        previo = ok ? `${R('ar_b_reto_ok')} ` : `${R('ar_b_reto_fallo', { v: q.v, n: n.v, cmp, lado })} `;
        if (!ok) await motor.dormir(300);
        resp = undefined;
      }
      narrar('ar_b_compara', { v: q.v, n: n.v, cmp, lado });
      await motor.dormir(420);
      S.marcas.set(idN, 'camino');
      q.ruta.push(n.v);
      const hijo = izq ? n.i : n.d;
      if (hijo) { q.en = hijo; continue; }
      // Aquí cuelga.
      const nuevo: NB = { v: q.v, i: null, d: null };
      if (izq) n.i = nuevo; else n.d = nuevo;
      S.comps = q.comps;
      quitarFicha();
      S.marcas.set(`b${nuevo.v}`, 'hallado');
      await aplicar(false);
      const h = bstAltura();
      const total = bstLista().length;
      const degenera = total >= 5 && h >= total - 1 ? ` ${R('ar_b_degenera', { h, n: total })}` : '';
      mando?.narrar(`${previo}${R('ar_b_inserta', { v: nuevo.v, p: n.v, lado, c: q.comps })}${degenera}`);
      previo = '';
      return;
    }
  }
  const posFicha = (): Punto => {
    const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(ficha?.getAttribute('transform') ?? '');
    return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 0, y: 0 };
  };

  async function buscarBst(v: number | undefined): Promise<void> {
    if (S.pend) return;
    instante();
    const buscado = v ?? p.bst.ausente;
    if (!S.raiz) { narrar('ar_b_vacio'); return; }
    limpiar();
    let n: NB | null = S.raiz;
    let comps = 0;
    ponerFicha(buscado, { x: posDe(`b${n.v}`).x, y: posDe(`b${n.v}`).y - 40 });
    let hallado = false;
    let ultimo: NB = n;
    let izq = false;
    while (n) {
      const id = `b${n.v}`;
      comps++;
      S.marcas.set(id, 'actual');
      await moverFicha(posFicha(), { x: posDe(id).x, y: posDe(id).y - R_NODO - 14 });
      pintar();
      await motor.dormir(380);
      if (buscado === n.v) { hallado = true; S.marcas.set(id, 'hallado'); break; }
      S.marcas.set(id, 'camino');
      ultimo = n;
      izq = buscado < n.v;
      n = izq ? n.i : n.d;
    }
    S.comps = comps;
    if (!hallado) {
      const h = huecoDe(ultimo, izq);
      await moverFicha(posFicha(), h);
      const hu = nodo('circle', { cx: h.x, cy: h.y, r: R_NODO, class: 'm-forma m-hueco m-fino m-disc' });
      gFicha.append(hu);
      window.setTimeout(() => hu.remove(), 1600);
      quitarFicha();
    } else quitarFicha();
    pintar();
    narrar(hallado ? 'ar_b_busca' : 'ar_b_busca_no', { v: buscado, c: comps, n: bstLista().length });
  }

  /* ==================================================================== HEAP ==== */

  async function insertarHeap(arg: number | undefined): Promise<void> {
    const v = arg ?? p.heap.reserva[S.heapRes];
    if (v === undefined) { narrar('ar_sin_mas'); return; }
    if (S.heap.length >= MAX_HEAP) { narrar('ar_h_lleno', { max: MAX_HEAP }); return; }
    if (arg === undefined) S.heapRes++;
    limpiar();
    S.comps = 0; S.swaps = 0;
    const it: ItemH = { id: `h${S.uid++}`, v };
    S.heap.push(it);
    const i = S.heap.length - 1;
    S.marcas.set(it.id, 'actual');
    await aplicar(false);
    narrar('ar_h_pone', { v, i });
    await motor.dormir(520);
    S.heapInicio = i;
    await subir(i, undefined);
  }

  /** Sube el elemento de `i` mientras sea menor que su padre. Con reto, se detiene a preguntar en cada nivel. */
  async function subir(i0: number, resp: 'sube' | 'queda' | undefined): Promise<void> {
    let i = i0;
    const inicio = S.heapInicio;
    for (;;) {
      if (i === 0) { await cierreSubida(inicio, i); return; }
      const pa = (i - 1) >> 1;
      const a = S.heap[i]!;
      const b = S.heap[pa]!;
      S.comps++;
      S.marcas.set(a.id, 'actual'); S.marcas.set(b.id, 'camino');
      pintar();
      const debe = a.v < b.v;
      if (resp === undefined && reto && !motor.rapido) {
        S.comps--;
        S.pend = { tipo: 'hup', i, pa };
        pintar();
        narrar('ar_h_reto_up', { v: a.v, p: b.v });
        return;
      }
      if (resp !== undefined) {
        const ok = (resp === 'sube') === debe;
        previo = ok ? `${R('ar_h_reto_ok')} ` : `${R(debe ? 'ar_h_reto_fallo_sube' : 'ar_h_reto_fallo_queda', { v: a.v, p: b.v })} `;
        resp = undefined;
      }
      if (!debe) {
        narrar('ar_h_ok', { v: a.v, p: b.v });
        await motor.dormir(380);
        await cierreSubida(inicio, i);
        return;
      }
      narrar('ar_h_sube', { v: a.v, p: b.v });
      S.heap[i] = b; S.heap[pa] = a;
      S.swaps++;
      await aplicar(false);
      await motor.dormir(240);
      S.marcas.delete(b.id);
      i = pa;
    }
  }
  async function cierreSubida(inicio: number, fin: number): Promise<void> {
    S.pend = null;
    const it = S.heap[fin]!;
    S.marcas.clear();
    S.marcas.set(it.id, 'hallado');
    pintar();
    const s = Math.floor(Math.log2(inicio + 1)) - Math.floor(Math.log2(fin + 1));
    if (s > 0) narrar('ar_h_fin_ins', { v: it.v, s });
    else if (previo) { mando?.narrar(previo.trim()); previo = ''; }
  }

  async function extraerHeap(): Promise<void> {
    if (S.pend) return;
    instante();
    if (!S.heap.length) { narrar('ar_h_vacio'); return; }
    limpiar();
    S.comps = 0; S.swaps = 0;
    const raiz = S.heap[0]!;
    const ultimo = S.heap[S.heap.length - 1]!;
    S.extraidos.push(raiz.v);
    // La raíz sale; el último ocupa su sitio.
    const nr = nv.get(raiz.id);
    const cr = celdas.get(raiz.id);
    narrar('ar_h_saca', { v: raiz.v, u: ultimo.v });
    await motor.tween(300, (k) => { nr?.g.setAttribute('opacity', String(1 - k)); cr?.setAttribute('opacity', String(1 - k)); });
    S.heap = S.heap.length === 1 ? [] : [ultimo, ...S.heap.slice(1, -1)];
    S.marcas.set(ultimo.id, 'actual');
    await aplicar(false);
    await motor.dormir(300);
    if (S.heap.length <= 1) { S.marcas.clear(); pintar(); return; }
    await bajar(0, undefined);
  }

  async function bajar(i0: number, resp: 'izq' | 'der' | 'queda' | undefined): Promise<void> {
    let i = i0;
    for (;;) {
      const izq = 2 * i + 1;
      const der = 2 * i + 2;
      const a = S.heap[i]!;
      if (izq >= S.heap.length) { await cierreBajada(a.id); return; }
      const menor = der < S.heap.length && S.heap[der]!.v < S.heap[izq]!.v ? der : izq;
      const cc = der < S.heap.length ? 2 : 1;
      S.comps += cc;
      const debe = a.v > S.heap[menor]!.v;
      S.marcas.set(a.id, 'actual');
      S.marcas.set(S.heap[izq]!.id, 'camino');
      if (der < S.heap.length) S.marcas.set(S.heap[der]!.id, 'camino');
      pintar();
      if (resp === undefined && reto && !motor.rapido) {
        S.comps -= cc;
        S.pend = { tipo: 'hdown', i, izq, der };
        pintar();
        const hijos = der < S.heap.length ? `${S.heap[izq]!.v} ${R('ar_y')} ${S.heap[der]!.v}` : String(S.heap[izq]!.v);
        narrar('ar_h_reto_down', { v: a.v, hijos });
        return;
      }
      if (resp !== undefined) {
        const correcta = debe ? (menor === izq ? 'izq' : 'der') : 'queda';
        if (resp === correcta) previo = `${R('ar_h_reto_ok')} `;
        else if (!debe) previo = `${R('ar_h_reto_fallo_queda_b', { v: a.v })} `;
        else previo = `${R('ar_h_reto_fallo_hijo', { v: a.v, h: S.heap[menor]!.v })} `;
        resp = undefined;
      }
      if (!debe) { await cierreBajada(a.id); return; }
      const b = S.heap[menor]!;
      narrar('ar_h_baja', { v: a.v, h: b.v });
      S.heap[i] = b; S.heap[menor] = a;
      S.swaps++;
      await aplicar(false);
      await motor.dormir(260);
      S.marcas.clear();
      i = menor;
    }
  }
  async function cierreBajada(id: string): Promise<void> {
    S.pend = null;
    S.marcas.clear();
    S.marcas.set(id, 'hallado');
    pintar();
    if (S.heap.length) narrar('ar_h_fin_ext', { s: S.swaps });
  }

  /* ==================================================================== TRIE ==== */

  async function insertarTrie(arg: string | undefined): Promise<void> {
    const w = arg ?? p.trie.reserva[S.trieRes];
    if (w === undefined) { narrar('ar_sin_mas'); return; }
    if (arg === undefined) S.trieRes++;
    limpiar();
    S.sugerencias = null;
    const ya = buscaTrie(S.trie, w);
    if (ya?.fin) { narrar('ar_t_ya', { w }); return; }
    // El camino que ya existía se ilumina letra a letra; después nace lo nuevo.
    let n = S.trie;
    S.marcas.set(n.id, 'camino');
    for (const ch of w) {
      const h = n.hijos.find((x) => x.ch === ch);
      if (!h) break;
      n = h;
      S.marcas.set(n.id, 'camino');
      pintar();
      await motor.dormir(200);
    }
    const { nuevos, reusa } = anadirTrie(S.trie, w);
    S.marcas.set(`t${w}`, 'hallado');
    await aplicar(false);
    narrar(nuevos ? 'ar_t_inserta' : 'ar_t_prefijo_marca', { w, n: nuevos, r: reusa });
  }

  async function tocaTrie(id: string): Promise<void> {
    const q = S.pend;
    if (q && q.tipo !== 'trie') return;
    const pref = id === 't' ? '' : id.slice(1);
    if (q && q.tipo === 'trie') {
      S.pend = null;
      const ok = id === `t${q.pref}`;
      previo = ok ? `${R('ar_t_reto_ok')} ` : `${R('ar_t_reto_fallo', { p: q.pref })} `;
      if (!ok) {
        const mal = nv.get(id);
        if (mal) destello(mal.c, 'm-agitar', 380);
        await motor.dormir(380);
      }
      await consultaTrie(q.pref);
      return;
    }
    await consultaTrie(pref);
  }

  async function consultaTrie(pref: string): Promise<void> {
    instante();
    limpiar();
    const fin = buscaTrie(S.trie, pref);
    if (!fin) { S.sugerencias = []; pintar(); narrar('ar_t_nada', { p: pref }); return; }
    // El camino del prefijo se enciende nivel a nivel y de ahí cuelga la rama entera.
    let n = S.trie;
    S.marcas.set(n.id, 'camino');
    for (const ch of pref) {
      n = n.hijos.find((x) => x.ch === ch)!;
      S.marcas.set(n.id, 'camino');
      pintar();
      await motor.dormir(220);
    }
    const marcarRama = (x: TN): void => { x.hijos.forEach((h) => { S.marcas.set(h.id, 'rama'); marcarRama(h); }); };
    marcarRama(fin);
    S.marcas.set(fin.id, 'actual');
    const lista = palabrasDe(fin, pref);
    S.sugerencias = lista;
    pintar();
    narrar(pref ? 'ar_t_prefijo' : 'ar_t_prefijo_vacio', { p: pref, n: lista.length, lista: lista.map((w) => `**${w}**`).join(', ') });
  }

  async function probarPrefijo(arg: string | undefined): Promise<void> {
    if (S.pend) return;
    instante();
    const pref = arg ?? p.trie.prefijos[S.prefRes % p.trie.prefijos.length]!;
    if (arg === undefined) S.prefRes++;
    if (reto && !motor.rapido) {
      limpiar();
      S.sugerencias = null;
      S.pend = { tipo: 'trie', pref };
      pintar();
      narrar('ar_t_reto_pregunta', { p: pref });
      return;
    }
    await consultaTrie(pref);
  }

  /* ----------------------------------------------------------- respuestas del reto -- */

  async function responder(id: string): Promise<void> {
    const q = S.pend;
    if (!q) return;
    if (q.tipo === 'bst') { S.pend = null; await seguirBst(q, id as 'i' | 'd'); return; }
    if (q.tipo === 'hup') { S.pend = null; await subir(q.i, id as 'sube' | 'queda'); return; }
    if (q.tipo === 'hdown') { S.pend = null; await bajar(q.i, id as 'izq' | 'der' | 'queda'); }
  }

  /* --------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    quitarFicha();
    previo = '';
    S = nuevoEstado();
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const guiones = (): PasoGuion[] => p.guiones[vista];
  const guion = crearGuion({
    motor,
    reiniciar,
    guion: guiones,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar(`ar_intro_${vista}`); },
      // En el guion nunca se pregunta: el reto es del usuario.
      insertar: async (a) => {
        const r = reto; reto = false;
        if (vista === 'bst') await insertarBstOp(a === undefined ? undefined : Number(a));
        else if (vista === 'heap') await insertarHeap(a === undefined ? undefined : Number(a));
        else await insertarTrie(a === undefined ? undefined : String(a));
        reto = r;
      },
      extraer: async () => { const r = reto; reto = false; await extraerHeap(); reto = r; },
      buscar: async (a) => { await buscarBst(a === undefined ? undefined : Number(a)); },
      prefijo: async (a) => { const r = reto; reto = false; await probarPrefijo(a === undefined ? undefined : String(a)); reto = r; },
    },
  });

  const botones = (): void => {
    const b = (id: string): HTMLButtonElement | undefined => mando?.boton(id);
    const mostrar = (id: string, on: boolean): void => { const x = b(id); if (x) x.hidden = !on; };
    mostrar('extraer', vista === 'heap');
    mostrar('buscar', vista === 'bst');
    mostrar('ordenados', vista === 'bst');
    mostrar('prefijo', vista === 'trie');
    rotularBoton(b('insertar'), R(vista === 'trie' ? 'ar_btn_palabra' : 'ar_btn_insertar'));
    if (filaBst) filaBst.style.display = vista === 'bst' ? '' : 'none';
    if (filaHeap) filaHeap.style.display = vista === 'heap' ? '' : 'none';
    if (filaTrie) filaTrie.style.display = vista === 'trie' ? '' : 'none';
  };

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'estructura', etiqueta: R('ar_ctl_estructura'), valor: vista, envolver: true,
      opciones: [{ id: 'bst', etiqueta: R('ar_op_bst') }, { id: 'heap', etiqueta: R('ar_op_heap') }, { id: 'trie', etiqueta: R('ar_op_trie') }],
      alCambiar(v) {
        vista = v as Vista;
        reto = false;
        mando?.boton('reto')?.setAttribute('aria-pressed', 'false');
        botones();
      },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 2400,
    acciones: [
      { id: 'insertar', etiqueta: R('ar_btn_insertar'), icono: 'sumar', alPulsar: () => guion.tocar(insertar) },
      { id: 'extraer', etiqueta: R('ar_btn_extraer'), icono: 'salir', alPulsar: () => guion.tocar(extraerHeap) },
      { id: 'buscar', etiqueta: R('ar_btn_buscar'), icono: 'paso', alPulsar: () => guion.tocar(() => buscarBst(undefined)) },
      {
        id: 'ordenados', etiqueta: R('ar_btn_ordenados'), icono: 'mas',
        alPulsar: () => guion.tocar(() => {
          ordenados = !ordenados;
          mando?.boton('ordenados')?.setAttribute('aria-pressed', String(ordenados));
          pintar();
          narrar(ordenados ? 'ar_b_ordenados_on' : 'ar_b_ordenados_off');
        }),
      },
      { id: 'prefijo', etiqueta: R('ar_btn_prefijo'), icono: 'paso', alPulsar: () => guion.tocar(() => probarPrefijo(undefined)) },
      {
        id: 'reto', etiqueta: R('ar_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.pend) { S.pend = null; quitarFicha(); limpiar(); pintar(); }
          narrar(reto ? `ar_reto_on_${vista}` : 'ar_reto_off');
        }),
      },
    ],
  });
  mando.boton('reto')?.setAttribute('aria-pressed', 'false');
  mando.boton('ordenados')?.setAttribute('aria-pressed', 'false');
  botones();

  cerrarPieza(contenedor, p);
  dibujar();

  return {
    destruir(): void {
      motor.destruir();
      medBst.destruir();
      medHeap.destruir();
      medTrie.destruir();
      marco.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}

/**
 * Mecánica «array-lista-viva»: la misma secuencia guardada como celdas contiguas y como nodos dispersos.
 *
 * Arriba, un array: celdas seguidas donde, para hacer hueco, los elementos se desplazan UNO A UNO. Abajo,
 * una lista enlazada con los mismos valores: sus nodos viven en sitios sueltos y no se mueven nunca; lo
 * único que cambia al insertar o borrar son las flechas (los punteros). Cada estructura cuenta los pasos
 * que le cuesta la operación, y es esa cuenta lo que se compara: insertar delante favorece a la lista,
 * acceder a una posición o añadir al final, al array. Un array lleno copia todo a una zona del doble.
 *
 * Se toca una POSICIÓN (en cualquiera de las dos) para aplicarle la operación elegida. En modo reto hay
 * que decir antes quién pagará menos.
 *
 * Pieza propia: el desplazamiento de las celdas y el reparto de los nodos en el espacio son el mensaje.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosArrayListaViva extends ParamsBase {
  rotulos: Record<string, string>;
  inicial: number[];
  capacidad: number;
  /** Los valores que van entrando, por turnos, al insertar. */
  reserva: number[];
  guion: PasoGuion[];
}

type Modo = 'insertar' | 'borrar' | 'acceder';
type Marca = 'nuevo' | 'mueve' | 'lee' | 'visto' | 'copia' | 'puntero';
interface ItemA { id: string; v: number }
interface ItemL { id: string; v: number; dir: number }
interface NodoL { g: SVGGElement; r: SVGRectElement; t: SVGTextElement }
interface Pregunta { op: Modo; pos: number; ca: number; cl: number }
interface Punto { x: number; y: number }

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };
const TACTIL_PX = 25.5;
/** Hasta cuántos elementos llega la demostración (el array solo se duplica una vez). */
const MAX_CAP = 12;

export function crearArrayListaViva(contenedor: HTMLElement, p: ParametrosArrayListaViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let modo: Modo = 'insertar';
  let reto = false;
  const nuevoEstado = () => {
    let uid = 0;
    const arr = p.inicial.map((v): ItemA => ({ id: `a${uid++}`, v }));
    const lst = p.inicial.map((v, k): ItemL => ({ id: `l${uid++}`, v, dir: k }));
    return {
      cap: p.capacidad, arr, lst, uid, sig: 0,
      aUlt: -1, lUlt: -1, aTot: 0, lTot: 0, aCur: 0, lCur: 0,
      hiA: new Map<string, Marca>(), hiL: new Map<string, Marca>(), flechas: [] as number[],
      pregunta: null as Pregunta | null,
    };
  };
  let S = nuevoEstado();

  /* ------------------------------------------------------------ marco y geometría -- */

  let svg: SVGSVGElement;
  let capa: SVGGElement;
  let s = 1;
  let L: ReturnType<typeof layout>;
  const elA = new Map<string, SVGGElement>();
  const elL = new Map<string, NodoL>();

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'aUlt', etiqueta: R('al_m_a_ult') },
    { id: 'lUlt', etiqueta: R('al_m_l_ult') },
    { id: 'aTot', etiqueta: R('al_m_a_tot'), barra: true },
    { id: 'lTot', etiqueta: R('al_m_l_tot'), barra: true },
  ]);

  function layout(estrecho: boolean, escala: number) {
    const h = Math.max(32, Math.ceil(TACTIL_PX / escala));
    const D = estrecho ? ESTRECHA : ANCHA;
    const cw = Math.min(50, (D.ancho - 16) / S.cap);
    if (!estrecho) {
      return {
        estrecho, h, cw, x0: 8, yA: 28, yIdx: 28 + h + 10, tA: 12, banda: 108, tL: 140,
        nw: 56, nh: Math.max(34, h), cols: 6, px: 104, nx0: 30, filas: [178, 244],
        D,
      };
    }
    return {
      estrecho, h, cw, x0: 8, yA: 30, yIdx: 30 + h + 10, tA: 12, banda: 100, tL: 128,
      nw: 52, nh: Math.max(34, h), cols: 4, px: 86, nx0: 16, filas: [172, 226, 280],
      D,
    };
  }
  const posCelda = (k: number): Punto => ({ x: L.x0 + k * L.cw + 1, y: L.yA });
  /** Las filas van en zigzag (la segunda de derecha a izquierda): el último nodo de una fila queda sobre el primero de la siguiente. */
  const colDe = (dir: number): number => (Math.floor(dir / L.cols) % 2 ? L.cols - 1 - (dir % L.cols) : dir % L.cols);
  const posSlot = (dir: number): Punto => ({ x: L.nx0 + colDe(dir) * L.px, y: L.filas[Math.floor(dir / L.cols)] ?? L.filas[0]! });
  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();
  const instante = (): void => { svg.classList.toggle('m-instante', instanteAhora()); };
  const ritmo = 300;

  let gFijo: SVGGElement;
  let gArr: SVGGElement;
  let gEnl: SVGGElement;
  let gLst: SVGGElement;
  let gBanda: SVGGElement;
  let txtCostA: SVGTextElement;
  let txtCostL: SVGTextElement;
  const hits: SVGGElement[] = [];

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    s = e.s;
    L = layout(e.estrecho, s);
    capa = e.g;
    elA.clear();
    elL.clear();
    hits.length = 0;
    gFijo = nodo('g');
    gArr = nodo('g');
    gEnl = nodo('g');
    gLst = nodo('g');
    gBanda = nodo('g');
    capa.append(gFijo, gArr, gEnl, gLst, gBanda);

    texto(gFijo, L.x0, L.tA, R('al_t_array'), 'm-txt m-tit', 'start');
    txtCostA = texto(gFijo, L.D.ancho - 8, L.tA, '', 'm-txt m-ac', 'end');
    texto(gFijo, L.x0, L.tL, R('al_t_lista'), 'm-txt m-tit', 'start');
    txtCostL = texto(gFijo, L.D.ancho - 8, L.tL, '', 'm-txt m-ac', 'end');
    // Las celdas del array: huecos fijos con su número, y encima, tocable, la zona de cada posición.
    for (let k = 0; k < S.cap; k++) {
      const q = posCelda(k);
      gFijo.append(nodo('rect', { x: q.x, y: q.y, width: L.cw - 2, height: L.h, rx: 6, class: 'm-forma m-hueco m-fino m-disc' }));
      texto(gFijo, q.x + (L.cw - 2) / 2, L.yIdx, String(k), 'm-txt m-sec m-mono');
      const g = nodo('g', { 'data-id': `celda${k}` });
      g.append(nodo('rect', { x: q.x, y: q.y, width: L.cw - 2, height: L.h, rx: 6, fill: 'transparent' }));
      g.append(nodo('rect', { x: q.x - 2, y: q.y - 2, width: L.cw + 2, height: L.h + 4, rx: 8, class: 'm-foco' }));
      g.addEventListener('click', () => { if (armada(k)) guion.tocar(() => tocaPosicion(k)); });
      g.addEventListener('keydown', (ev) => {
        if (armada(k) && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.stopPropagation(); guion.tocar(() => tocaPosicion(k)); }
      });
      gFijo.append(g);
      hits.push(g);
    }
    S.arr.forEach((it, k) => crearElemA(it, posCelda(k), true));
    S.lst.forEach((it) => crearElemL(it, true));
    pintar();
  }

  function crearElemA(it: ItemA, pos: Punto, quieto: boolean): SVGGElement {
    const g = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}`, 'pointer-events': 'none' });
    g.append(nodo('rect', { x: 0, y: 0, width: L.cw - 2, height: L.h, rx: 6, class: 'm-forma m-tinte m-ac' }));
    texto(g, (L.cw - 2) / 2, L.h / 2 + 1, String(it.v), 'm-txt m-neg m-mono');
    colocar(g, pos.x, pos.y);
    gArr.append(g);
    elA.set(it.id, g);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => g.classList.remove('m-sin'));
    return g;
  }

  function crearElemL(it: ItemL, quieto: boolean): NodoL {
    const g = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}` });
    const r = nodo('rect', { x: 0, y: 0, width: L.nw, height: L.nh, rx: 8, class: 'm-forma m-tinte m-ac' });
    g.append(r, nodo('rect', { x: -3, y: -3, width: L.nw + 6, height: L.nh + 6, rx: 11, class: 'm-foco' }));
    const t = texto(g, L.nw / 2, L.nh / 2 + 1, String(it.v), 'm-txt m-neg m-mono');
    tocable(g, '', () => { const k = S.lst.findIndex((x) => x.id === it.id); if (k >= 0) guion.tocar(() => tocaPosicion(k)); });
    const q = posSlot(it.dir);
    colocar(g, q.x, q.y);
    gLst.append(g);
    const v = { g, r, t };
    elL.set(it.id, v);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => g.classList.remove('m-sin'));
    return v;
  }

  /* ------------------------------------------------------------ estado → dibujo -- */

  const armada = (k: number): boolean => !S.pregunta && (k < S.arr.length || (k === S.arr.length && modo === 'insertar' && S.arr.length < S.cap + (S.cap < MAX_CAP ? 1 : 0)));

  function pintar(): void {
    // Zonas tocables del array.
    hits.forEach((g, k) => {
      const on = armada(k);
      g.classList.toggle('m-tocable', on);
      if (on) {
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', R(`al_aria_${modo}_a`, { k }));
      } else { g.removeAttribute('role'); g.removeAttribute('tabindex'); g.removeAttribute('aria-label'); }
    });
    S.lst.forEach((it, k) => elL.get(it.id)?.g.setAttribute('aria-label', S.pregunta ? R('al_aria_nodo', { v: it.v }) : R(`al_aria_${modo}_l`, { k, v: it.v })));
    S.lst.forEach((it) => { const e = elL.get(it.id); if (e) e.g.setAttribute('tabindex', S.pregunta ? '-1' : '0'); });
    // Marcas.
    const clase = (m: Marca | undefined): string => (m === 'nuevo' || m === 'copia' ? 'm-visto' : m === 'lee' || m === 'mueve' || m === 'puntero' ? 'm-tinte m-ac m-actual' : m === 'visto' ? 'm-tinte m-ac m-fino' : 'm-tinte m-ac');
    S.arr.forEach((it) => {
      const g = elA.get(it.id);
      const m = S.hiA.get(it.id);
      g?.firstElementChild?.setAttribute('class', `m-forma ${clase(m)}`);
      g?.lastElementChild?.setAttribute('class', `m-txt m-neg m-mono${m === 'nuevo' || m === 'copia' ? ' m-sobre' : ''}`);
    });
    S.lst.forEach((it) => {
      const e = elL.get(it.id);
      const m = S.hiL.get(it.id);
      e?.r.setAttribute('class', `m-forma ${clase(m)}`);
      e?.t.setAttribute('class', `m-txt m-neg m-mono${m === 'nuevo' ? ' m-sobre' : ''}`);
    });
    pintarEnlaces();
    pintarBanda();
    pintarCostes();
  }

  function pintarCostes(): void {
    txtCostA.textContent = R('al_pasos', { c: S.aCur });
    txtCostL.textContent = R('al_pasos', { c: S.lCur });
    const t = (c: number): string => (c < 0 ? '—' : R('al_pasos', { c }));
    const mx = Math.max(1, S.aTot, S.lTot);
    medidores.poner('aUlt', t(S.aUlt));
    medidores.poner('lUlt', t(S.lUlt));
    medidores.poner('aTot', R('al_pasos', { c: S.aTot }), S.aTot / mx);
    medidores.poner('lTot', R('al_pasos', { c: S.lTot }), S.lTot / mx);
  }

  /** Las flechas de la lista, recalculadas desde las posiciones de los nodos (que no se mueven). */
  function pintarEnlaces(): void {
    gEnl.replaceChildren();
    const { nw, nh } = L;
    const cab = S.lst[0];
    if (cab) {
      const q = posSlot(cab.dir);
      // La etiqueta va donde no estorbe: a la izquierda, encima, debajo o a la derecha del primer nodo, sin tocar otro nodo ni la flecha que sale hacia el siguiente.
      const sig0 = S.lst[1] ? posSlot(S.lst[1].dir) : null;
      const sale = !sig0 ? '' : sig0.x + nw <= q.x ? 'izq' : sig0.x >= q.x + nw ? 'der' : sig0.y > q.y ? 'abajo' : 'arriba';
      const ancho = 46;
      const ocupa = (x0: number, y0: number, x1: number, y1: number): boolean => x0 < 0 || x1 > L.D.ancho || S.lst.some((x) => {
        if (x === cab) return false;
        const r = posSlot(x.dir);
        return x0 < r.x + nw + 6 && x1 > r.x - 6 && y0 < r.y + nh + 6 && y1 > r.y - 6;
      });
      const opciones = [
        { lado: 'izq', x: q.x - 6, y: q.y + nh / 2, ancla: 'end' as const, caja: [q.x - 6 - ancho, q.y, q.x - 6, q.y + nh] },
        { lado: 'arriba', x: q.x + nw / 2, y: q.y - 10, ancla: 'middle' as const, caja: [q.x + nw / 2 - ancho / 2, q.y - 22, q.x + nw / 2 + ancho / 2, q.y - 2] },
        { lado: 'abajo', x: q.x + nw / 2, y: q.y + nh + 12, ancla: 'middle' as const, caja: [q.x + nw / 2 - ancho / 2, q.y + nh + 2, q.x + nw / 2 + ancho / 2, q.y + nh + 22] },
        { lado: 'der', x: q.x + nw + 6, y: q.y + nh / 2, ancla: 'start' as const, caja: [q.x + nw + 6, q.y, q.x + nw + 6 + ancho, q.y + nh] },
      ];
      const lugar = opciones.find((o) => o.lado !== sale && !ocupa(o.caja[0]!, o.caja[1]!, o.caja[2]!, o.caja[3]!)) ?? opciones.find((o) => o.lado !== sale) ?? opciones[1]!;
      texto(gEnl, lugar.x, lugar.y, R('al_cabeza_rotulo'), 'm-txt m-sec', lugar.ancla);
    }
    S.lst.forEach((it, k) => {
      const a = posSlot(it.dir);
      const sig = S.lst[k + 1];
      const resalta = S.flechas.includes(k);
      if (!sig) { texto(gEnl, a.x + nw + 10, a.y + nh / 2, '∅', 'm-txt m-sec', 'start'); return; }
      const b = posSlot(sig.dir);
      let A: Punto; let B: Punto; let C1: Punto; let C2: Punto;
      if (b.x >= a.x + nw) {
        A = { x: a.x + nw, y: a.y + nh / 2 }; B = { x: b.x, y: b.y + nh / 2 };
        const dx = Math.max(14, (B.x - A.x) / 2); C1 = { x: A.x + dx, y: A.y }; C2 = { x: B.x - dx, y: B.y };
      } else if (b.x + nw <= a.x) {
        A = { x: a.x, y: a.y + nh / 2 }; B = { x: b.x + nw, y: b.y + nh / 2 };
        const dx = Math.max(14, (A.x - B.x) / 2); C1 = { x: A.x - dx, y: A.y }; C2 = { x: B.x + dx, y: B.y };
      } else {
        const abajo = b.y > a.y;
        A = { x: a.x + nw / 2, y: abajo ? a.y + nh : a.y }; B = { x: b.x + nw / 2, y: abajo ? b.y : b.y + nh };
        const dy = Math.max(14, Math.abs(B.y - A.y) / 2) * (abajo ? 1 : -1); C1 = { x: A.x, y: A.y + dy }; C2 = { x: B.x, y: B.y - dy };
      }
      const clase = resalta ? 'm-rastro' : 'm-linea';
      gEnl.append(nodo('path', { d: `M${A.x},${A.y} C${C1.x},${C1.y} ${C2.x},${C2.y} ${B.x},${B.y}`, class: clase, ...(resalta ? { 'stroke-dasharray': 'none' } : {}) }));
      // La punta, orientada según el último tramo de la curva.
      const ang = Math.atan2(B.y - C2.y, B.x - C2.x);
      const pta = (r: number, d: number): string => `${B.x + Math.cos(ang + d) * r},${B.y + Math.sin(ang + d) * r}`;
      gEnl.append(nodo('polygon', { points: `${B.x},${B.y} ${pta(-9, 0.45)} ${pta(-9, -0.45)}`, class: resalta ? 'm-punto' : 'm-punto m-neutro' }));
    });
  }

  function pintarBanda(): void {
    gBanda.replaceChildren();
    const q = S.pregunta;
    if (!q) return;
    const th = Math.max(28, Math.ceil(TACTIL_PX / s));
    const w = L.estrecho ? 78 : 96;
    const gap = 10;
    const y = L.banda - th / 2;
    const opciones = [{ id: 'a', t: R('al_op_array') }, { id: 'l', t: R('al_op_lista') }, { id: 'e', t: R('al_op_igual') }];
    const total = opciones.length * w + (opciones.length - 1) * gap;
    const x0 = L.D.ancho - 8 - total;
    texto(gBanda, x0 - 10, L.banda, R('al_quien_gana'), 'm-txt m-ac', 'end');
    opciones.forEach((o, i) => {
      const g = nodo('g', { class: 'm-reto' });
      const x = x0 + i * (w + gap);
      g.append(nodo('rect', { x, y, width: w, height: th, rx: 9, class: 'm-forma m-tinte m-ac' }));
      g.append(nodo('rect', { x: x - 3, y: y - 3, width: w + 6, height: th + 6, rx: 12, class: 'm-foco' }));
      texto(g, x + w / 2, L.banda + 1, o.t, 'm-txt m-neg');
      tocable(g, R('al_aria_op', { o: o.t }), () => guion.tocar(() => responder(o.id)));
      gBanda.append(g);
    });
  }

  /* ----------------------------------------------------------- operaciones -- */

  /** Lo que cuesta cada operación en cada estructura. Se calcula antes (para el reto) y se cuenta después. */
  function costes(op: Modo, pos: number): { ca: number; cl: number } {
    const n = S.arr.length;
    if (op === 'insertar') return { ca: (n === S.cap ? n : 0) + (n - pos) + 1, cl: pos + 2 };
    if (op === 'borrar') return { ca: n - pos - 1 + 1, cl: pos + 1 };
    return { ca: 1, cl: pos + 1 };
  }

  async function tocaPosicion(pos: number): Promise<void> {
    if (S.pregunta) return;
    await operar(modo, pos);
  }

  async function operar(op: Modo, pos: number, previo = ''): Promise<void> {
    instante();
    const n = S.arr.length;
    if (op === 'insertar' && n >= MAX_CAP) { narrar('al_lleno', { max: MAX_CAP }); return; }
    if (op !== 'insertar' && n === 0) { narrar('al_vacio'); return; }
    pos = Math.max(0, Math.min(op === 'insertar' ? n : n - 1, pos));
    if (reto && !motor.rapido && !previo) {
      const c = costes(op, pos);
      S.pregunta = { op, pos, ...c };
      pintar();
      narrar('al_reto_pregunta', { op: R(`al_verbo_${op}`), pos });
      return;
    }
    S.hiA.clear(); S.hiL.clear(); S.flechas = [];
    S.aCur = 0; S.lCur = 0;
    const valor = p.reserva[S.sig % p.reserva.length]!;
    if (op === 'insertar') S.sig++;
    if (op === 'insertar') await insertarArray(pos, valor, previo);
    else if (op === 'borrar') await borrarArray(pos, previo);
    else await accederArray(pos, previo);
    if (op === 'insertar') await insertarLista(pos, valor);
    else if (op === 'borrar') await borrarLista(pos);
    else await accederLista(pos);
    S.aUlt = S.aCur; S.lUlt = S.lCur; S.aTot += S.aCur; S.lTot += S.lCur;
    S.hiA.clear(); S.hiL.clear(); S.flechas = [];
    pintar();
  }

  async function responder(id: string): Promise<void> {
    const q = S.pregunta;
    if (!q) return;
    S.pregunta = null;
    const gana = q.ca < q.cl ? 'a' : q.cl < q.ca ? 'l' : 'e';
    const previo = id === gana
      ? R('al_reto_ok', { r: R(`al_gana_${gana}`) })
      : R('al_reto_fallo', { r: R(`al_gana_${gana}`) });
    pintar();
    await operar(q.op, q.pos, `${previo} `);
  }

  const paso = async (lado: 'a' | 'l', marcas: () => void): Promise<void> => {
    if (lado === 'a') S.aCur++; else S.lCur++;
    marcas();
    pintar();
    await motor.dormir(ritmo);
  };

  /* ---- insertar ---- */

  async function insertarArray(pos: number, valor: number, previo: string): Promise<void> {
    const n = S.arr.length;
    if (n === S.cap) {
      narrar('al_crece', { n });
      S.cap *= 2;
      marco.capa.replaceChildren();
      dibujar();
      await motor.dormir(ritmo);
      for (const it of S.arr) await paso('a', () => { S.hiA.set(it.id, 'copia'); });
      S.hiA.clear();
      pintar();
    }
    const k = n - pos;
    mando?.narrar(`${previo}${R(k ? 'al_desplaza' : 'al_sin_desplaza', { pos, k })}`);
    for (let i = n - 1; i >= pos; i--) {
      const it = S.arr[i]!;
      const g = elA.get(it.id);
      if (g) colocar(g, posCelda(i + 1).x, posCelda(i + 1).y);
      await paso('a', () => { S.hiA.set(it.id, 'mueve'); });
    }
    const nuevo: ItemA = { id: `a${S.uid++}`, v: valor };
    S.arr.splice(pos, 0, nuevo);
    const g = crearElemA(nuevo, posCelda(pos), true);
    if (!instanteAhora()) await motor.dormir(34);
    g.classList.remove('m-sin');
    S.hiA.set(nuevo.id, 'nuevo');
    await paso('a', () => undefined);
    destello(g.firstElementChild!, 'm-rebote');
  }

  async function insertarLista(pos: number, valor: number): Promise<void> {
    if (pos > 0) narrar('al_recorre', { pos });
    else narrar('al_cabeza');
    await motor.dormir(ritmo);
    for (let j = 0; j < pos; j++) { const it = S.lst[j]!; await paso('l', () => { S.hiL.set(it.id, 'visto'); }); }
    // El nodo nuevo va al sitio libre más cercano a sus vecinos: de preferencia en su misma fila, para que la lista se lea de izquierda a derecha;
    // un renglón más abajo (más caro) solo cuando no queda sitio al lado.
    const libres = Array.from({ length: L.cols * L.filas.length }, (_, d) => d).filter((d) => !S.lst.some((x) => x.dir === d));
    const prev = S.lst[pos - 1];
    const sig = S.lst[pos];
    const coste = (d: number): number => {
      const q = posSlot(d);
      return [prev, sig].reduce((t, v) => {
        if (!v) return t;
        const r = posSlot(v.dir);
        return t + Math.abs(q.x - r.x) + 2.5 * Math.abs(q.y - r.y);
      }, 0);
    };
    const lista = libres.length ? libres : [0];
    lista.sort((x, y) => coste(x) - coste(y) || x - y);
    const dir = lista[0] ?? 0;
    const nuevo: ItemL = { id: `l${S.uid++}`, v: valor, dir };
    S.lst.splice(pos, 0, nuevo);
    const e = crearElemL(nuevo, true);
    if (!instanteAhora()) await motor.dormir(34);
    e.g.classList.remove('m-sin');
    S.lCur += 2;
    S.hiL.set(nuevo.id, 'nuevo');
    S.flechas = [...(pos > 0 ? [pos - 1] : []), pos];
    pintar();
    mando?.narrar(R('al_enlaza', { v: valor, ca: S.aCur, cl: S.lCur }));
    await motor.dormir(ritmo * 2);
    destello(e.r, 'm-rebote');
  }

  /* ---- borrar ---- */

  async function borrarArray(pos: number, previo: string): Promise<void> {
    const n = S.arr.length;
    const k = n - pos - 1;
    mando?.narrar(`${previo}${R('al_borra', { pos, k })}`);
    const quitado = S.arr[pos]!;
    const gq = elA.get(quitado.id);
    if (gq) gq.style.opacity = '0';
    await paso('a', () => { S.hiA.set(quitado.id, 'lee'); });
    for (let i = pos + 1; i < n; i++) {
      const it = S.arr[i]!;
      const g = elA.get(it.id);
      if (g) colocar(g, posCelda(i - 1).x, posCelda(i - 1).y);
      await paso('a', () => { S.hiA.set(it.id, 'mueve'); });
    }
    S.arr.splice(pos, 1);
    gq?.remove();
    elA.delete(quitado.id);
  }

  async function borrarLista(pos: number): Promise<void> {
    if (pos > 0) narrar('al_recorre', { pos });
    else narrar('al_cabeza_borra');
    await motor.dormir(ritmo);
    for (let j = 0; j < pos; j++) { const it = S.lst[j]!; await paso('l', () => { S.hiL.set(it.id, 'visto'); }); }
    const quitado = S.lst[pos]!;
    S.lCur += 1;
    S.hiL.set(quitado.id, 'lee');
    pintar();
    mando?.narrar(R('al_desenlaza', { v: quitado.v, ca: S.aCur, cl: S.lCur }));
    await motor.dormir(ritmo * 2);
    const e = elL.get(quitado.id);
    S.lst.splice(pos, 1);
    S.hiL.delete(quitado.id);
    e?.g.remove();
    elL.delete(quitado.id);
    S.flechas = pos > 0 ? [pos - 1] : [];
    pintar();
    await motor.dormir(ritmo);
  }

  /* ---- acceder ---- */

  async function accederArray(pos: number, previo: string): Promise<void> {
    const it = S.arr[pos]!;
    mando?.narrar(`${previo}${R('al_acceso_ar', { pos })}`);
    await paso('a', () => { S.hiA.set(it.id, 'lee'); });
    await motor.dormir(ritmo);
  }

  async function accederLista(pos: number): Promise<void> {
    narrar('al_acceso_li_inicio', { pos });
    await motor.dormir(ritmo);
    for (let j = 0; j <= pos; j++) { const it = S.lst[j]!; await paso('l', () => { S.hiL.set(it.id, j === pos ? 'lee' : 'visto'); }); }
    mando?.narrar(R('al_acceso_li', { pos, c: pos + 1, ca: S.aCur, cl: S.lCur }));
    await motor.dormir(ritmo);
  }

  /* --------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    S = nuevoEstado();
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: p.guion,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar('al_intro', { n: p.inicial.length, cap: p.capacidad }); },
      // En el guion nunca se pregunta: el reto es del usuario.
      insertar: async (pos) => { const r = reto; reto = false; await operar('insertar', Number(pos ?? S.arr.length)); reto = r; },
      borrar: async (pos) => { const r = reto; reto = false; await operar('borrar', Number(pos ?? 0)); reto = r; },
      acceder: async (pos) => { const r = reto; reto = false; await operar('acceder', Number(pos ?? 0)); reto = r; },
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'modo', etiqueta: R('al_ctl_modo'), valor: modo, reinicia: false,
      opciones: [{ id: 'insertar', etiqueta: R('al_op_insertar') }, { id: 'borrar', etiqueta: R('al_op_borrar') }, { id: 'acceder', etiqueta: R('al_op_acceder') }],
      alCambiar(v) { modo = v as Modo; pintar(); narrar(`al_modo_${modo}`); },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 3600,
    acciones: [
      {
        id: 'reto', etiqueta: R('al_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.pregunta) { S.pregunta = null; pintar(); }
          narrar(reto ? 'al_reto_on' : 'al_reto_off');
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
      medidores.destruir();
      marco.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}

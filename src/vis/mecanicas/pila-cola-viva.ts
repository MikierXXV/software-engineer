/**
 * Mecánica «pila-cola-viva»: platos, taquilla y un grafo que se recorre con pila o con cola.
 *
 * Dos vistas con la misma idea. En la de PLATOS, el mismo número entra en una pila de platos y en una
 * fila de cine: tú metes y sacas, y en modo reto adivinas qué plato sale. En la de GRAFO, la frontera
 * del recorrido es una pila o una cola y el orden de visita lo decide ella: la pila se hunde, la cola
 * se expande. La metáfora física (platos, taquilla) es la imagen cotidiana de este concepto y no se
 * generaliza a otros: por eso es una pieza propia y no una variante de `estructura-viva`.
 *
 * Los elementos son PERSISTENTES: cada plato y cada persona es un elemento que vive mientras está en
 * la estructura, y su posición se declara (`colocar`); el movimiento lo hace la transición CSS.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMotor, destello, escalar, onda, tocable, type CajaDiseno, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

type Pos = [number, number];

export interface ParametrosPilaColaViva extends ParamsBase {
  rotulos: Record<string, string>;
  /** Cuántos elementos caben, en pantalla ancha y en estrecha (en móvil caben menos platos). */
  maximo: { ancho: number; estrecho: number };
  grafo: {
    inicio: string;
    aristas: Array<[string, string]>;
    posiciones: { ancha: Record<string, Pos>; estrecha: Record<string, Pos> };
  };
  guiones: { platos: PasoGuion[]; grafo: PasoGuion[] };
}

type Vista = 'platos' | 'pila' | 'cola';
interface Item { id: string; v: number }
interface EstadoGrafo { visit: string[]; front: string[]; actual: string | null; fin: boolean }

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };
/** Mínimo táctil con margen, en píxeles de pantalla (lenguaje.ts: 24 + 5 %). */
const TACTIL_PX = 25.5;

export function crearPilaColaViva(contenedor: HTMLElement, p: ParametrosPilaColaViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let vista: Vista = 'platos';
  let reto = false;
  const nuevoEstado = () => ({
    pila: [] as Item[], cola: [] as Item[], sig: 0, salP: [] as number[], salC: [] as number[], uid: 0,
    esperando: false,
    g: { visit: [], front: [], actual: null, fin: false } as EstadoGrafo,
  });
  let S = nuevoEstado();

  /* ---- adyacencia a partir de las aristas, en el orden en que se declaran ---- */
  const ADJ = new Map<string, string[]>();
  for (const [a, b] of p.grafo.aristas) {
    ADJ.set(a, [...(ADJ.get(a) ?? []), b]);
    ADJ.set(b, [...(ADJ.get(b) ?? []), a]);
  }

  /* ------------------------------------------------------------ marco y geometría -- */

  let svg: SVGSVGElement;
  let capa: SVGGElement;
  let s = 1;
  let L: ReturnType<typeof layout>;
  const mapa = new Map<string, SVGGElement>();

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  svg = marco.svg;

  function layout(estrecho: boolean, escala: number) {
    // El plato tiene que medir al menos TACTIL_PX en pantalla: su alto en unidades depende de la escala.
    const h = Math.max(26, Math.ceil(TACTIL_PX / escala));
    const maximo = estrecho ? p.maximo.estrecho : p.maximo.ancho;
    if (!estrecho) {
      return {
        estrecho, h, maximo,
        tP: { x: 170, y: 20 }, tC: { x: 545, y: 20 },
        pila: { cx: 170, base: 236, w: 124 },
        cola: { x0: 476, step: 42, floor: 236 },
        taq: { x: 396, w: 54, h: 84, floor: 236 },
        entrada: { x: 350, y: 92 },
        salP: { lx: 40, x: 124, y: 270, p: 31 },
        salC: { lx: 396, x: 480, y: 270, p: 31 },
        graf: { pos: p.grafo.posiciones.ancha, r: 18, tray: { x: 430, y: 128, slot: 40, n: 6 }, tit: { x: 550, y: 22 }, regla: { x: 550, y: 58 }, vis: { lx: 430, ly: 222, x: 446, y: 252, p: 32 } },
      };
    }
    return {
      estrecho, h, maximo,
      tP: { x: 100, y: 16 }, tC: { x: 200, y: 232 },
      pila: { cx: 100, base: 188, w: 112 },
      cola: { x0: 96, step: 56, floor: 322 },
      taq: { x: 12, w: 46, h: 72, floor: 322 },
      entrada: { x: 282, y: 70 },
      salP: { lx: 12, x: 80, y: 212, p: 28 },
      salC: { lx: 12, x: 84, y: 346, p: 30 },
      graf: { pos: p.grafo.posiciones.estrecha, r: 18, tray: { x: 40, y: 282, slot: 46, n: 6 }, tit: { x: 180, y: 244 }, regla: null, vis: { lx: 12, ly: 346, x: 166, y: 346, p: 28 } },
    };
  }

  const posPlato = (k: number) => ({ x: L.pila.cx - L.pila.w / 2, y: L.pila.base - 3 - (k + 1) * (L.h + 2) });
  const posPersona = (k: number) => ({ x: L.cola.x0 + k * L.cola.step, y: L.cola.floor - 3 });

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    s = e.s;
    L = layout(e.estrecho, s);
    capa = e.g;
    mapa.clear();
    gChip.clear();
    if (vista === 'platos') dibujarPlatos(); else dibujarGrafo();
  }

  /** Con salto o movimiento reducido las piezas se colocan sin transición. */
  const instante = (): void => { svg.classList.toggle('m-instante', motor.rapido || movimientoReducido()); };

  /* ====================================================== VISTA 1 · PLATOS Y FILA == */

  let gHuecos: SVGGElement;
  let gSalidas: SVGGElement;
  let numSig: SVGTextElement;
  let gEntrada: SVGGElement;

  function dibujarPlatos(): void {
    const { pila, cola, taq } = L;
    texto(capa, L.tP.x, L.tP.y, R('pv_titulo_pila'), 'm-txt m-tit');
    texto(capa, L.tC.x, L.tC.y, R('pv_titulo_cola'), 'm-txt m-tit');
    // La bandeja de la pila, el suelo de la fila y la taquilla.
    capa.append(nodo('line', { x1: pila.cx - pila.w / 2 - 16, x2: pila.cx + pila.w / 2 + 16, y1: pila.base, y2: pila.base, class: 'm-suelo' }));
    capa.append(nodo('line', { x1: taq.x, x2: (L.estrecho ? ESTRECHA.ancho : ANCHA.ancho) - 10, y1: cola.floor, y2: cola.floor, class: 'm-suelo' }));
    const ty = taq.floor - 3 - taq.h;
    capa.append(nodo('rect', { x: taq.x, y: ty, width: taq.w, height: taq.h, rx: 6, class: 'm-forma' }));
    capa.append(nodo('rect', { x: taq.x + 8, y: ty + 16, width: taq.w - 16, height: 26, rx: 4, class: 'm-forma m-tinte m-fino' }));
    texto(capa, taq.x + taq.w / 2, ty - 12, R('pv_taquilla'), 'm-txt m-sec');
    gHuecos = nodo('g');
    capa.append(gHuecos);

    // La entrada: el número que se va a meter en las dos a la vez.
    const e = L.entrada;
    gEntrada = nodo('g', { 'data-id': 'entrada' });
    gEntrada.append(nodo('rect', { x: e.x - 34, y: e.y - 52, width: 68, height: 80, fill: 'transparent' }));
    texto(gEntrada, e.x, e.y - 40, R('pv_siguiente'), 'm-txt m-sec');
    gEntrada.append(nodo('rect', { x: e.x - 26, y: e.y - 22, width: 52, height: 44, rx: 10, class: 'm-forma m-tinte m-ac m-enfasis' }));
    gEntrada.append(nodo('rect', { x: e.x - 30, y: e.y - 26, width: 60, height: 52, rx: 13, class: 'm-foco' }));
    numSig = texto(gEntrada, e.x, e.y + 1, '', 'm-txt m-neg m-mono');
    tocable(gEntrada, R('pv_aria_entrada'), () => guion.tocar(meter));
    capa.append(gEntrada);
    gSalidas = nodo('g');
    capa.append(gSalidas);

    // Lo que ya estaba (tras un cambio de tamaño).
    S.pila.forEach((it, k) => crearPlato(it, posPlato(k), true));
    S.cola.forEach((it, k) => crearPersona(it, posPersona(k), true));
    pintarMeta();
  }

  function pintarMeta(): void {
    gHuecos.replaceChildren();
    if (S.pila.length < L.maximo) {
      const q = posPlato(S.pila.length);
      gHuecos.append(nodo('rect', { x: q.x, y: q.y, width: L.pila.w, height: L.h, rx: L.h / 2, class: 'm-forma m-hueco m-fino m-disc' }));
    }
    if (S.cola.length < L.maximo) {
      const q = posPersona(S.cola.length);
      gHuecos.append(nodo('rect', { x: q.x - 17, y: q.y - 52, width: 34, height: 52, rx: 12, class: 'm-forma m-hueco m-fino m-disc' }));
    }
    if (S.pila.length) texto(gHuecos, L.pila.cx + L.pila.w / 2 + 10, posPlato(S.pila.length - 1).y + L.h / 2, R('pv_cima'), 'm-txt m-ac', 'start');
    if (S.cola.length) {
      const q0 = posPersona(0);
      texto(gHuecos, q0.x, q0.y - 66, R('pv_frente'), 'm-txt m-ac');
      if (S.cola.length > 1) {
        const qf = posPersona(S.cola.length - 1);
        texto(gHuecos, qf.x, qf.y - 66, R('pv_final'), 'm-txt m-sec');
      }
    }
    numSig.textContent = S.sig < 100 ? String(S.sig) : '·';
    gEntrada.setAttribute('opacity', S.pila.length >= L.maximo ? '0.45' : '1');
    // Los platos: solo el de la cima se saca; en reto, cualquiera se puede señalar.
    S.pila.forEach((it, k) => {
      const g = mapa.get(it.id);
      if (!g) return;
      const cima = k === S.pila.length - 1;
      g.setAttribute('aria-label', S.esperando ? R('pv_aria_plato_reto', { v: it.v }) : cima ? R('pv_aria_plato_cima', { v: it.v }) : R('pv_aria_plato', { v: it.v }));
    });
    // Las tiras de salida.
    gSalidas.replaceChildren();
    const tira = (cfg: { lx: number; x: number; y: number; p: number }, lista: number[]): void => {
      texto(gSalidas, cfg.lx, cfg.y, R('pv_salen'), 'm-txt m-sec', 'start');
      if (!lista.length) texto(gSalidas, cfg.x, cfg.y, R('pv_ninguna'), 'm-txt m-sec', 'start');
      lista.forEach((v, k) => {
        const x = cfg.x + k * cfg.p;
        gSalidas.append(nodo('rect', { x: x - 13, y: cfg.y - 13, width: 26, height: 26, rx: 7, class: 'm-forma m-tinte m-ac' }));
        texto(gSalidas, x, cfg.y + 1, String(v), 'm-txt m-neg m-mono');
      });
    };
    tira(L.salP, S.salP);
    tira(L.salC, S.salC);
  }

  function crearPlato(it: Item, pos: { x: number; y: number }, quieto: boolean): SVGGElement {
    const w = L.pila.w;
    const h = L.h;
    const g = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}` });
    const cuerpo = nodo('g', { class: 'm-cuerpo' });
    cuerpo.append(nodo('rect', { x: 0, y: 0, width: w, height: h, rx: h / 2, class: 'm-forma m-ac' }));
    cuerpo.append(nodo('line', { x1: 16, x2: w - 16, y1: 5, y2: 5, class: 'm-linea m-fino' }));
    texto(cuerpo, w / 2, h / 2 + 2, String(it.v), 'm-txt m-neg m-mono');
    g.append(cuerpo, nodo('rect', { x: -3, y: -3, width: w + 6, height: h + 6, rx: h / 2 + 3, class: 'm-foco' }));
    tocable(g, R('pv_aria_plato', { v: it.v }), () => guion.tocar(() => tocaPlato(it)));
    colocar(g, pos.x, pos.y);
    capa.append(g);
    mapa.set(it.id, g);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => g.classList.remove('m-sin'));
    return g;
  }

  function crearPersona(it: Item, pos: { x: number; y: number }, quieto: boolean): SVGGElement {
    const g = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}` });
    g.append(nodo('circle', { cx: 0, cy: -40, r: 9, class: 'm-forma m-ac' }));
    g.append(nodo('path', { d: 'M-16,0 v-14 a16,16 0 0 1 32,0 v14 z', class: 'm-forma m-tinte m-ac' }));
    texto(g, 0, -11, String(it.v), 'm-txt m-neg m-mono');
    colocar(g, pos.x, pos.y);
    capa.append(g);
    mapa.set(it.id, g);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => g.classList.remove('m-sin'));
    return g;
  }
  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();

  function acomodar(): void {
    S.pila.forEach((it, k) => { const q = posPlato(k); const g = mapa.get(it.id); if (g) colocar(g, q.x, q.y); });
    S.cola.forEach((it, k) => { const q = posPersona(k); const g = mapa.get(it.id); if (g) colocar(g, q.x, q.y); });
  }

  async function meter(): Promise<void> {
    if (S.esperando) return;
    instante();
    if (S.pila.length >= L.maximo) { narrar('pv_llena', { max: L.maximo, v: S.sig }); return; }
    const v = S.sig++;
    const ip: Item = { id: `p${S.uid++}`, v };
    const ic: Item = { id: `c${S.uid++}`, v };
    const e = L.entrada;
    // Nacen en la entrada, sin transición, y al siguiente fotograma van a su sitio.
    const gp = crearPlato(ip, { x: e.x - L.pila.w / 2, y: e.y - L.h / 2 }, true);
    const gc = crearPersona(ic, { x: e.x, y: e.y + 26 }, true);
    S.pila.push(ip);
    S.cola.push(ic);
    if (!instanteAhora()) await motor.dormir(34);
    gp.classList.remove('m-sin');
    gc.classList.remove('m-sin');
    acomodar();
    pintarMeta();
    const cuerpo = gp.firstElementChild;
    if (cuerpo) destello(cuerpo, 'm-rebote');
    narrar('pv_mete', { v });
    await motor.dormir(380);
  }

  async function sacar(): Promise<void> {
    if (S.esperando) return;
    instante();
    if (!S.pila.length) { narrar('pv_vacias'); return; }
    if (reto && !motor.rapido) {
      S.esperando = true;
      capa.querySelectorAll('.m-it.m-tocable').forEach((g) => g.classList.add('m-reto'));
      pintarMeta();
      narrar('pv_reto_pregunta');
      return;
    }
    await sacarYa('');
  }

  async function sacarYa(previo: string): Promise<void> {
    instante();
    const pl = S.pila.pop()!;
    const co = S.cola.shift()!;
    const gp = mapa.get(pl.id)!;
    const gc = mapa.get(co.id)!;
    const sp = { x: L.salP.x + S.salP.length * L.salP.p - 13, y: L.salP.y - 13 };
    const sc = { x: L.salC.x + S.salC.length * L.salC.p, y: L.salC.y + 13 };
    colocar(gp, sp.x - (L.pila.w - 26) / 2, sp.y - (L.h - 26) / 2);
    colocar(gc, sc.x, sc.y);
    gp.style.opacity = '0';
    gc.style.opacity = '0';
    acomodar();
    S.salP.push(pl.v);
    S.salC.push(co.v);
    mando?.narrar(`${previo}${R('pv_saca', { p: pl.v, c: co.v })}${S.pila.length === 0 && S.salP.length >= 3 ? R('pv_resumen', { a: S.salP.join(' · '), b: S.salC.join(' · ') }) : ''}`);
    await motor.dormir(420);
    gp.remove();
    gc.remove();
    mapa.delete(pl.id);
    mapa.delete(co.id);
    pintarMeta();
  }

  async function tocaPlato(it: Item): Promise<void> {
    const cima = S.pila[S.pila.length - 1];
    if (!cima) return;
    if (S.esperando) {
      const g = mapa.get(it.id);
      S.esperando = false;
      capa.querySelectorAll('.m-reto').forEach((x) => x.classList.remove('m-reto'));
      if (it.id === cima.id) { await sacarYa(`${R('pv_reto_ok')} `); return; }
      const cuerpo = g?.firstElementChild;
      if (cuerpo) destello(cuerpo, 'm-agitar', 380);
      await motor.dormir(380);
      await sacarYa(`${R('pv_reto_fallo', { v: cima.v })} `);
      return;
    }
    if (it.id === cima.id) await sacarYa('');
  }

  /* ========================================================= VISTA 2 · GRAFO == */

  const gChip = new Map<string, SVGGElement>();
  let gNodos: Record<string, { c: SVGCircleElement; t: SVGTextElement }> = {};
  let rastro: SVGPathElement;
  let gBandeja: SVGGElement;
  let gMarcas: SVGGElement;
  let gVisita: SVGGElement;
  let titFront: SVGTextElement;
  let txtRegla: SVGTextElement | null = null;

  const esPila = (): boolean => vista === 'pila';
  const posNodo = (id: string): Pos => L.graf.pos[id]!;
  const posChip = (k: number) => ({ x: L.graf.tray.x + 12 + k * L.graf.tray.slot, y: L.graf.tray.y - 17 });

  function dibujarGrafo(): void {
    const G = L.graf;
    gNodos = {};
    for (const [a, b] of p.grafo.aristas) {
      const [x1, y1] = posNodo(a);
      const [x2, y2] = posNodo(b);
      capa.append(nodo('line', { x1, y1, x2, y2, class: 'm-linea' }));
    }
    rastro = nodo('path', { class: 'm-rastro' });
    capa.append(rastro);
    for (const id of Object.keys(G.pos)) {
      const [cx, cy] = posNodo(id);
      const g = nodo('g', { 'data-id': id });
      const c = nodo('circle', { cx, cy, r: G.r, class: 'm-forma' });
      g.append(c, nodo('circle', { cx, cy, r: G.r + 4, class: 'm-foco' }));
      const t = texto(g, cx, cy + 1, id, 'm-txt m-neg m-mono');
      tocable(g, R('pv_aria_nodo', { id }), () => guion.tocar(() => empezar(id)));
      capa.append(g);
      gNodos[id] = { c, t };
    }
    // La bandeja de la frontera: la pila se cierra por la izquierda; la cola está abierta por los dos lados.
    const tr = G.tray;
    titFront = texto(capa, G.tit.x, G.tit.y, '', 'm-txt m-tit');
    gBandeja = nodo('g');
    capa.append(gBandeja);
    const x0 = tr.x;
    const y = tr.y;
    const w = tr.slot * tr.n + 14;
    gBandeja.append(nodo('line', { x1: x0, x2: x0 + w, y1: y + 22, y2: y + 22, class: 'm-suelo' }));
    gBandeja.append(nodo('line', { x1: x0, x2: x0 + w, y1: y - 22, y2: y - 22, class: 'm-suelo' }));
    if (esPila()) gBandeja.append(nodo('line', { x1: x0, x2: x0, y1: y - 22, y2: y + 22, class: 'm-suelo' }));
    gMarcas = nodo('g');
    gBandeja.append(gMarcas);
    txtRegla = G.regla ? texto(capa, G.regla.x, G.regla.y, '', 'm-txt m-sec') : null;
    gVisita = nodo('g');
    capa.append(gVisita);
    // Las fichas de la frontera, ya existentes, vuelven a su sitio.
    S.g.front.forEach((id) => crearChip(id, true));
    pintarGrafo();
  }

  function crearChip(id: string, quieto: boolean): SVGGElement {
    const c = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}` });
    c.append(nodo('rect', { x: 0, y: 0, width: 34, height: 34, rx: 9, class: 'm-forma m-tinte m-ac' }));
    texto(c, 17, 18, id, 'm-txt m-neg m-mono');
    const [x, y] = posNodo(id);
    colocar(c, x - 17, y - 17);
    capa.append(c);
    gChip.set(id, c);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('m-sin')));
    return c;
  }

  function pintarGrafo(): void {
    const G = L.graf;
    const g = S.g;
    for (const [id, n] of Object.entries(gNodos)) {
      const visto = g.visit.includes(id);
      const enF = g.front.includes(id);
      const actual = g.actual === id;
      n.c.setAttribute('class', `m-forma${visto ? ' m-visto' : enF ? ' m-ac m-disc m-enfasis' : ''}${actual ? ' m-actual' : ''}`);
      n.t.setAttribute('class', `m-txt m-neg m-mono${visto ? ' m-sobre' : ''}`);
    }
    rastro.setAttribute('d', g.visit.map((id, k) => `${k ? 'L' : 'M'}${posNodo(id)[0]},${posNodo(id)[1]}`).join(' '));
    // La frontera: cada ficha nace sobre su nodo y se desliza a la bandeja.
    g.front.forEach((id) => { if (!gChip.has(id)) crearChip(id, true); });
    g.front.forEach((id, k) => {
      const c = gChip.get(id)!;
      const q = posChip(k);
      requestAnimationFrame(() => { c.classList.remove('m-sin'); colocar(c, q.x, q.y); c.style.opacity = '1'; });
      if (instanteAhora()) { c.classList.remove('m-sin'); colocar(c, q.x, q.y); c.style.opacity = '1'; }
    });
    gChip.forEach((c) => c.classList.remove('m-sale'));
    const saleId = g.front[esPila() ? g.front.length - 1 : 0];
    if (saleId) gChip.get(saleId)?.classList.add('m-sale');
    gMarcas.replaceChildren();
    const tr = G.tray;
    if (!g.front.length) texto(gMarcas, tr.x + (tr.slot * tr.n) / 2, tr.y, g.fin ? R('pv_vacia') : R('pv_sin_empezar'), 'm-txt m-sec');
    texto(gMarcas, tr.x + tr.slot * tr.n + 14, tr.y + 42, esPila() ? R('pv_bandeja_pila') : R('pv_bandeja_cola'), 'm-txt m-sec', 'end');
    if (!esPila()) texto(gMarcas, tr.x, tr.y + 42, R('pv_sale'), 'm-txt m-sec', 'start');
    titFront.textContent = esPila() ? R('pv_front_pila') : R('pv_front_cola');
    if (txtRegla) txtRegla.textContent = esPila() ? R('pv_regla_pila') : R('pv_regla_cola');
    // El orden de visita.
    gVisita.replaceChildren();
    const V = G.vis;
    texto(gVisita, V.lx, V.ly, R('pv_orden_visita'), 'm-txt m-sec', 'start');
    if (!g.visit.length) texto(gVisita, V.x, V.y, R('pv_ninguna'), 'm-txt m-sec', 'start');
    g.visit.forEach((id, k) => {
      const x = V.x + k * V.p;
      gVisita.append(nodo('rect', { x: x - 13, y: V.y - 13, width: 26, height: 26, rx: 7, class: 'm-sol' }));
      texto(gVisita, x, V.y + 1, id, 'm-txt m-sobre m-mono');
    });
  }

  async function empezar(id: string): Promise<void> {
    instante();
    S.g = { visit: [], front: [id], actual: null, fin: false };
    gChip.forEach((c) => c.remove());
    gChip.clear();
    pintarGrafo();
    narrar('pv_g_intro', { id });
  }

  async function visitar(): Promise<void> {
    instante();
    const g = S.g;
    if (!g.front.length) { g.fin = true; pintarGrafo(); return; }
    const pila = esPila();
    const id = pila ? g.front.pop()! : g.front.shift()!;
    // La ficha sale hacia su nodo y se apaga.
    const chip = gChip.get(id);
    gChip.delete(id);
    if (chip) {
      const [x, y] = posNodo(id);
      colocar(chip, x - 17, y - 17);
      chip.style.opacity = '0';
      if (instanteAhora()) chip.remove(); else window.setTimeout(() => chip.remove(), 400);
    }
    g.visit.push(id);
    g.actual = id;
    const nuevos = (ADJ.get(id) ?? []).filter((v) => !g.visit.includes(v) && !g.front.includes(v));
    (pila ? [...nuevos].reverse() : nuevos).forEach((v) => g.front.push(v));
    if (!g.front.length) g.fin = true;
    const [ox, oy] = posNodo(id);
    void onda(motor, capa, ox, oy, L.graf.r, 30).catch(() => undefined);
    pintarGrafo();
    const lista = nuevos.map((x) => `**${x}**`).join(R('pv_g_y'));
    let frase = R('pv_g_sale', { id, de: R(pila ? 'pv_g_de_pila' : 'pv_g_de_cola') });
    frase += ` ${nuevos.length ? R('pv_g_entran', { lista }) : R('pv_g_sin_vecinos')}`;
    if (g.fin) frase += ` ${R(pila ? 'pv_g_fin_pila' : 'pv_g_fin_cola', { orden: g.visit.join(' → ') })}`;
    mando?.narrar(frase);
    await motor.dormir(450);
  }

  /* ----------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    S = nuevoEstado();
    S.esperando = false;
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const guiones = { platos: p.guiones.platos, pila: p.guiones.grafo, cola: p.guiones.grafo };
  const guion = crearGuion({
    motor,
    reiniciar,
    guion: () => guiones[vista],
    mando: () => mando,
    acciones: {
      intro: async () => { narrar('pv_intro'); },
      meter,
      // En el guion, sacar nunca pide adivinar: el reto es del usuario.
      sacar: async () => { const r = reto; reto = false; await sacar(); reto = r; },
      empezar: async (id) => empezar(String(id ?? p.grafo.inicio)),
      visitar,
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'vista', etiqueta: R('pv_ctl_vista'), valor: vista, envolver: true,
      opciones: [{ id: 'platos', etiqueta: R('pv_op_platos') }, { id: 'pila', etiqueta: R('pv_op_pila') }, { id: 'cola', etiqueta: R('pv_op_cola') }],
      alCambiar(v) {
        vista = v as Vista;
        reto = false;
        const cambia = (): void => {
          const b = (id: string): HTMLButtonElement | undefined => mando?.boton(id);
          const platos = vista === 'platos';
          for (const id of ['meter', 'sacar', 'reto']) { const x = b(id); if (x) x.hidden = !platos; }
          const x = b('visitar');
          if (x) x.hidden = platos;
          const r = b('reto');
          r?.setAttribute('aria-pressed', 'false');
        };
        cambia();
      },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 2000,
    acciones: [
      { id: 'meter', etiqueta: R('pv_btn_meter'), icono: 'sumar', alPulsar: () => guion.tocar(meter) },
      { id: 'sacar', etiqueta: R('pv_btn_sacar'), icono: 'salir', alPulsar: () => guion.tocar(sacar) },
      {
        id: 'reto', etiqueta: R('pv_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.esperando) { S.esperando = false; capa.querySelectorAll('.m-reto').forEach((x) => x.classList.remove('m-reto')); pintarMeta(); }
          narrar(reto ? 'pv_reto_on' : 'pv_reto_off');
        }),
      },
      { id: 'visitar', etiqueta: R('pv_btn_visitar'), icono: 'paso', alPulsar: () => guion.tocar(visitar) },
    ],
  });
  mando.boton('reto')?.setAttribute('aria-pressed', 'false');
  const vis = mando.boton('visitar');
  if (vis) vis.hidden = true;

  cerrarPieza(contenedor, p);
  dibujar();

  return {
    destruir(): void {
      motor.destruir();
      marco.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}

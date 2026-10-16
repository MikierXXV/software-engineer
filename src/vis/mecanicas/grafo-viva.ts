/**
 * Mecánica «grafo-viva»: un mismo grafo recorrido con una cola, con una pila o con una cola de prioridad.
 *
 * Lo único que cambia entre los tres recorridos es la ESTRUCTURA que guarda lo pendiente (la frontera),
 * así que se dibuja aparte, con fichas persistentes que nacen sobre su nodo y se deslizan a la bandeja.
 * Los algoritmos son los del código del concepto: la cola marca al meter; la pila marca al sacar, y por
 * eso admite repetidos (las fichas huecas son nodos ya visitados que se descartarán); Dijkstra saca el
 * pendiente más barato y mejora a sus vecinos. Las aristas gruesas son el árbol de descubrimiento: ancho
 * en la cola, un camino hondo en la pila.
 *
 * Tres filas («Cola», «Pila», «Prioridad») guardan el orden de visita de cada recorrido y NO se borran
 * al cambiar de uno a otro, para ver el mismo grafo con las tres estructuras. Tocar un nodo cambia el
 * origen; el reto pide señalar qué nodo sale ahora.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, onda, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

type Pos = [number, number];
type Algo = 'bfs' | 'dfs' | 'dij';

export interface ParametrosGrafoViva extends ParamsBase {
  rotulos: Record<string, string>;
  grafo: {
    origen: string;
    nodos: string[];
    /** Arista y su peso: el peso solo cuenta en Dijkstra. */
    aristas: Array<[string, string, number]>;
    posiciones: { ancha: Record<string, Pos>; estrecha: Record<string, Pos> };
  };
}

interface Ficha { uid: number; id: string; from?: string; d?: number }

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 454 };
const TACTIL_PX = 25.5;
const ALGOS: Algo[] = ['bfs', 'dfs', 'dij'];
const ESTRUCTURA: Record<Algo, string> = { bfs: 'cola', dfs: 'pila', dij: 'prio' };

export function crearGrafoViva(contenedor: HTMLElement, p: ParametrosGrafoViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  /** El veredicto del reto va delante de lo primero que cuente la máquina después. */
  let veredicto = '';
  const decir = (txt: string): void => { mando?.narrar(veredicto ? `${veredicto} ${txt}` : txt); veredicto = ''; };
  const narrar = (clave: string, vars?: Record<string, string | number>): void => decir(R(clave, vars));

  const G = p.grafo;
  const orden = new Map(G.nodos.map((id, i) => [id, i]));
  const ADJ = new Map<string, Array<{ id: string; w: number }>>();
  for (const [a, b, w] of G.aristas) {
    ADJ.set(a, [...(ADJ.get(a) ?? []), { id: b, w }]);
    ADJ.set(b, [...(ADJ.get(b) ?? []), { id: a, w }]);
  }
  for (const [id, v] of ADJ) ADJ.set(id, v.sort((x, y) => orden.get(x.id)! - orden.get(y.id)!));
  const vecinos = (id: string): Array<{ id: string; w: number }> => ADJ.get(id) ?? [];

  let algo: Algo = 'bfs';
  let reto = false;
  let origen = G.origen;
  /** El orden de cada recorrido, desde el mismo origen; sobrevive al cambio de algoritmo. */
  let ordenes: Record<Algo, string[]> = { bfs: [], dfs: [], dij: [] };
  let ordenesDe = G.origen;

  const nuevo = () => ({
    visit: [] as string[], visitados: new Set<string>(), desc: new Set<string>(),
    front: [] as Ficha[], padre: {} as Record<string, string>, dist: {} as Record<string, number>, cerrados: new Set<string>(),
    actual: null as string | null, fin: false, uid: 0, esperando: null as { resp: string } | null, sobrantes: 0,
  });
  let S = nuevo();

  /* ------------------------------------------------------------ marco y geometría -- */

  let capa: SVGGElement;
  let s = 1;
  let L: ReturnType<typeof layout>;
  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'visitados', etiqueta: R('gv_m_visitados'), barra: true },
    { id: 'frontera', etiqueta: R('gv_m_frontera') },
  ]);

  function layout(estrecho: boolean, escala: number) {
    const chip = Math.max(estrecho ? 34 : 30, Math.ceil(TACTIL_PX / escala));
    if (!estrecho) {
      return {
        estrecho, chip, pos: G.posiciones.ancha, r: 18,
        tit: { x: 430, y: 22 }, regla: { x: 430, y: 46 },
        tray: { x: 430, y: 104, w: 262, pitch: Math.max(chip + 2, 32) },
        sale: { y: 138 },
        vis: { ty: 172, y0: 198, paso: 28, lx: 430, x0: 510, p: 21, w: 19 },
      };
    }
    return {
      estrecho, chip, pos: G.posiciones.estrecha, r: 17,
      tit: { x: 12, y: 246 }, regla: { x: 12, y: 268 },
      tray: { x: 12, y: 304, w: 336, pitch: Math.max(chip + 4, 40) },
      sale: { y: 338 },
      vis: { ty: 364, y0: 388, paso: 26, lx: 12, x0: 102, p: 29, w: 26 },
    };
  }
  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();
  const instante = (): void => { svg.classList.toggle('m-instante', instanteAhora()); };
  const posNodo = (id: string): Pos => L.pos[id]!;

  let gArista: SVGGElement;
  let gNodos: SVGGElement;
  let gPanel: SVGGElement;
  let gFichas: SVGGElement;
  let nodosSvg: Record<string, { g: SVGGElement; c: SVGCircleElement; t: SVGTextElement }> = {};
  let aristasSvg: Array<{ a: string; b: string; l: SVGLineElement; q: SVGGElement }> = [];
  let badges: SVGGElement;
  const fichas = new Map<number, SVGGElement>();

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    s = e.s;
    L = layout(e.estrecho, s);
    capa = e.g;
    fichas.clear();
    // La bandeja y los títulos fijos.
    const T = L.tray;
    const fijo = nodo('g');
    capa.append(fijo);
    fijo.append(nodo('line', { x1: T.x, x2: T.x + T.w, y1: T.y + L.chip / 2 + 5, y2: T.y + L.chip / 2 + 5, class: 'm-suelo' }));
    fijo.append(nodo('line', { x1: T.x, x2: T.x + T.w, y1: T.y - L.chip / 2 - 5, y2: T.y - L.chip / 2 - 5, class: 'm-suelo' }));
    if (algo === 'dfs') fijo.append(nodo('line', { x1: T.x, x2: T.x, y1: T.y - L.chip / 2 - 5, y2: T.y + L.chip / 2 + 5, class: 'm-suelo' }));
    // El grafo: aristas (con su peso, que solo se ve en Dijkstra) y nodos.
    gArista = nodo('g');
    capa.append(gArista);
    aristasSvg = [];
    for (const [a, b, w] of G.aristas) {
      const [x1, y1] = posNodo(a);
      const [x2, y2] = posNodo(b);
      const l = nodo('line', { x1, y1, x2, y2, class: 'm-linea' });
      gArista.append(l);
      const q = nodo('g');
      if (algo === 'dij') {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        q.append(nodo('rect', { x: mx - 12, y: my - 10, width: 24, height: 20, rx: 6, class: 'gv-etq' }));
        texto(q, mx, my + 1, String(w), 'm-txt m-sec m-mono');
      }
      aristasSvg.push({ a, b, l, q });
    }
    for (const x of aristasSvg) gArista.append(x.q);
    gNodos = nodo('g');
    capa.append(gNodos);
    nodosSvg = {};
    for (const id of G.nodos) {
      const [cx, cy] = posNodo(id);
      const g = nodo('g', { 'data-id': id });
      const c = nodo('circle', { cx, cy, r: L.r, class: 'm-forma' });
      g.append(nodo('circle', { cx, cy, r: L.r + 6, fill: 'transparent' }), c, nodo('circle', { cx, cy, r: L.r + 4, class: 'm-foco' }));
      const t = texto(g, cx, cy + 1, id, 'm-txt m-neg m-mono');
      tocable(g, R('gv_aria_nodo', { id }), () => guion.tocar(() => tocaNodo(id)));
      gNodos.append(g);
      nodosSvg[id] = { g, c, t };
    }
    badges = nodo('g', { 'pointer-events': 'none' });
    capa.append(badges);
    gPanel = nodo('g');
    capa.append(gPanel);
    gFichas = nodo('g');
    capa.append(gFichas);
    S.front.forEach((f) => crearFicha(f, true));
    pintar(true);
  }

  /* ----------------------------------------------------------------- las fichas -- */

  const posFicha = (k: number, n: number): { x: number; y: number } => {
    const T = L.tray;
    const paso = Math.min(T.pitch, (T.w - L.chip - 12) / Math.max(1, n - 1));
    return { x: T.x + 8 + k * paso, y: T.y - L.chip / 2 };
  };

  function crearFicha(f: Ficha, quieta: boolean): SVGGElement {
    const g = nodo('g', { class: `m-it${quieta ? ' m-sin' : ''}` });
    const rect = nodo('rect', { x: 0, y: 0, width: L.chip, height: L.chip, rx: 9, class: 'm-forma m-tinte m-ac' });
    g.append(rect, nodo('rect', { x: -3, y: -3, width: L.chip + 6, height: L.chip + 6, rx: 12, class: 'm-foco' }));
    texto(g, L.chip / 2, L.chip / 2 + 1, f.id, 'm-txt m-neg m-mono');
    tocable(g, R('gv_aria_ficha', { id: f.id }), () => guion.tocar(() => tocaFicha(f)));
    const [x, y] = posNodo(f.id);
    colocar(g, x - L.chip / 2, y - L.chip / 2);
    gFichas.append(g);
    fichas.set(f.uid, g);
    if (!instanteAhora()) requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove('m-sin')));
    return g;
  }

  /** Sincroniza las fichas con la frontera: las nuevas nacen sobre su nodo y todas se deslizan a su sitio. */
  function sincronizar(): void {
    const vivas = new Set(S.front.map((f) => f.uid));
    for (const [uid, g] of fichas) {
      if (vivas.has(uid)) continue;
      fichas.delete(uid);
      g.style.opacity = '0';
      if (instanteAhora()) g.remove(); else window.setTimeout(() => g.remove(), 420);
    }
    const n = S.front.length;
    S.front.forEach((f, k) => {
      const g = fichas.get(f.uid) ?? crearFicha(f, true);
      const q = posFicha(k, n);
      const poner = (): void => { g.classList.remove('m-sin'); colocar(g, q.x, q.y); g.style.opacity = '1'; };
      if (instanteAhora()) poner(); else requestAnimationFrame(poner);
      const rect = g.querySelector('rect');
      const rancia = algo === 'dfs' && S.visitados.has(f.id);
      rect?.setAttribute('class', `m-forma ${rancia ? 'm-hueco m-disc' : 'm-tinte m-ac'}`);
      g.classList.toggle('m-sale', k === (algo === 'dfs' ? n - 1 : 0));
      g.classList.toggle('m-reto', S.esperando !== null && !rancia);
      g.setAttribute('aria-label', R(rancia ? 'gv_aria_rancia' : S.esperando ? 'gv_aria_reto_ficha' : 'gv_aria_ficha', { id: f.id }));
    });
  }

  /* --------------------------------------------------------------- estado → dibujo -- */

  function pintar(redibujo = false): void {
    void redibujo;
    const enFront = new Set(S.front.map((f) => f.id));
    const visto = (id: string): boolean => (algo === 'dfs' ? S.visitados.has(id) : S.visit.includes(id));
    for (const id of G.nodos) {
      const n = nodosSvg[id]!;
      const v = visto(id);
      const f = !v && enFront.has(id);
      n.c.setAttribute('class', `m-forma${v ? ' m-visto' : f ? ' m-ac m-disc m-enfasis' : ''}${S.actual === id ? ' m-actual' : ''}`);
      n.t.setAttribute('class', `m-txt m-neg m-mono${v ? ' m-sobre' : ''}`);
      n.g.classList.toggle('m-reto', S.esperando !== null && f);
      n.g.setAttribute('aria-label', R(S.esperando ? 'gv_aria_reto_nodo' : 'gv_aria_nodo', { id }));
    }
    // El árbol de descubrimiento.
    const arbol = new Set(Object.entries(S.padre).flatMap(([h, pa]) => [`${h}>${pa}`, `${pa}>${h}`]));
    for (const x of aristasSvg) x.l.setAttribute('class', `m-linea${arbol.has(`${x.a}>${x.b}`) ? ' gv-arbol' : ''}`);
    // Distancias de Dijkstra, al lado de cada nodo.
    badges.replaceChildren();
    if (algo === 'dij') {
      for (const [id, d] of Object.entries(S.dist)) {
        const [x, y] = posNodo(id);
        // El número va por el lado del nodo donde no llegan aristas (ni sus pesos).
        const dirs = vecinos(id).map((q) => Math.atan2(posNodo(q.id)[1] - y, posNodo(q.id)[0] - x));
        let mejor = -Math.PI / 2;
        let puntos = -1;
        for (let k = 0; k < 12; k++) {
          const ang = -Math.PI / 2 + (k * Math.PI) / 6;
          const libre = Math.min(...dirs.map((d) => Math.abs(Math.atan2(Math.sin(ang - d), Math.cos(ang - d)))));
          if (libre > puntos + 1e-6) { puntos = libre; mejor = ang; }
        }
        const dx = Math.cos(mejor);
        const dy = Math.sin(mejor);
        const bx = Math.max(10, Math.min(L.estrecho ? ESTRECHA.ancho - 10 : ANCHA.ancho - 10, x + dx * (L.r + 12)));
        texto(badges, bx, Math.max(14, Math.min(y + dy * (L.r + 12), L.estrecho ? L.tit.y - 18 : 999)), String(d), S.cerrados.has(id) ? 'm-txt m-ac m-mono' : 'm-txt m-sec m-mono');
      }
    }
    pintarPanel();
    sincronizar();
    medidores.poner('visitados', R('gv_de', { k: S.visit.length, max: G.nodos.length }), S.visit.length / G.nodos.length);
    medidores.poner('frontera', String(S.front.length));
  }

  function pintarPanel(): void {
    gPanel.replaceChildren();
    const est = ESTRUCTURA[algo];
    texto(gPanel, L.tit.x, L.tit.y, R(`gv_front_${est}`), 'm-txt m-tit', 'start');
    texto(gPanel, L.regla.x, L.regla.y, R(`gv_regla_${est}`), 'm-txt m-sec', 'start');
    const T = L.tray;
    if (!S.front.length) texto(gPanel, T.x + T.w / 2, T.y, S.fin ? R('gv_vacia') : R('gv_sin_empezar'), 'm-txt m-sec');
    if (algo === 'dfs') texto(gPanel, T.x + T.w, L.sale.y, R('gv_sale_der'), 'm-txt m-ac', 'end');
    else texto(gPanel, T.x, L.sale.y, R('gv_sale_izq'), 'm-txt m-ac', 'start');
    if (algo !== 'dij') texto(gPanel, algo === 'dfs' ? T.x : T.x + T.w, L.sale.y, R('gv_entra'), 'm-txt m-sec', algo === 'dfs' ? 'start' : 'end');
    // Las tres filas: el orden de visita de cada recorrido, desde el mismo origen.
    const V = L.vis;
    texto(gPanel, V.lx, V.ty, R('gv_orden'), 'm-txt m-tit', 'start');
    ALGOS.forEach((a, k) => {
      const y = V.y0 + k * V.paso;
      const activo = a === algo;
      texto(gPanel, V.lx, y, R(`gv_fila_${ESTRUCTURA[a]}`), activo ? 'm-txt m-ac' : 'm-txt m-sec', 'start');
      const lista = activo ? S.visit : ordenes[a];
      if (!lista.length) texto(gPanel, V.x0, y, R('gv_ninguna'), 'm-txt m-sec', 'start');
      lista.forEach((id, j) => {
        const x = V.x0 + j * V.p;
        gPanel.append(nodo('rect', { x: x - V.w / 2, y: y - 12, width: V.w, height: 24, rx: 6, class: activo ? 'm-sol' : 'm-forma m-tinte m-ac m-fino' }));
        texto(gPanel, x, y + 1, id, activo ? 'm-txt m-sobre m-mono' : 'm-txt m-neg m-mono');
      });
    });
  }

  /* -------------------------------------------------------------------- algoritmos -- */

  const lista = (ids: string[]): string => {
    const n = ids.map((x) => `**${x}**`);
    if (n.length < 2) return n.join('');
    return `${n.slice(0, -1).join(', ')}${R(n.length > 2 ? 'gv_y_ultimo' : 'gv_y')}${n[n.length - 1]}`;
  };
  const ficha = (id: string, extra: Partial<Ficha> = {}): Ficha => ({ uid: S.uid++, id, ...extra });

  /** Quién sale ahora (lo que el reto pregunta). */
  function proximo(): string | null {
    if (algo === 'bfs' || algo === 'dij') return S.front[0]?.id ?? null;
    for (let k = S.front.length - 1; k >= 0; k--) if (!S.visitados.has(S.front[k]!.id)) return S.front[k]!.id;
    return null;
  }

  async function empezar(id: string, todos = false): Promise<void> {
    instante();
    origen = id;
    if (todos || id !== ordenesDe) { ordenes = { bfs: [], dfs: [], dij: [] }; ordenesDe = id; }
    ordenes[algo] = [];
    S = nuevo();
    fichas.forEach((g) => g.remove());
    fichas.clear();
    S.front = [ficha(id, algo === 'dij' ? { d: 0 } : {})];
    if (algo === 'bfs') S.desc.add(id);
    if (algo === 'dij') S.dist[id] = 0;
    pintar();
    narrar(`gv_intro_${ESTRUCTURA[algo]}`, { id });
  }

  async function visitar(): Promise<void> {
    if (S.esperando) return;
    instante();
    if (S.fin || !S.front.length) { narrar('gv_ya'); return; }
    if (reto && !motor.rapido) {
      const resp = proximo();
      if (!resp) return;
      S.esperando = { resp };
      pintar();
      narrar(`gv_reto_${ESTRUCTURA[algo]}`);
      return;
    }
    await visitarYa();
  }

  async function visitarYa(): Promise<void> {
    instante();
    let frase = '';
    let v: string;
    if (algo === 'bfs') {
      const f = S.front.shift()!;
      v = f.id;
      S.visit.push(v);
      const nuevos = vecinos(v).map((x) => x.id).filter((x) => !S.desc.has(x));
      for (const x of nuevos) { S.desc.add(x); S.padre[x] = v; S.front.push(ficha(x)); }
      frase = R('gv_sale_cola', { id: v }) + ' ' + (nuevos.length ? R('gv_entran_cola', { lista: lista(nuevos) }) : R('gv_sin_vecinos'));
      if (!S.front.length) { S.fin = true; frase += ' ' + R('gv_fin_cola', { orden: S.visit.join(' → ') }); }
    } else if (algo === 'dfs') {
      let rep = 0;
      while (S.front.length && S.visitados.has(S.front[S.front.length - 1]!.id)) { S.front.pop(); rep++; }
      const f = S.front.pop()!;
      v = f.id;
      S.visitados.add(v);
      S.visit.push(v);
      if (f.from) S.padre[v] = f.from;
      const nuevos = vecinos(v).map((x) => x.id).filter((x) => !S.visitados.has(x));
      for (const x of nuevos) S.front.push(ficha(x, { from: v }));
      if (rep) frase += R('gv_descarta', { n: rep }) + ' ';
      frase += R('gv_sale_pila', { id: v }) + ' ';
      frase += nuevos.length ? R('gv_entran_pila', { lista: lista(nuevos), ultimo: nuevos[nuevos.length - 1]! }) : R('gv_sin_vecinos');
      // Todo visitado: lo que queda en la pila son repetidos y se descarta de una vez.
      if (S.visit.length >= G.nodos.length || !S.front.length) {
        S.sobrantes = S.front.length;
        S.front = [];
        S.fin = true;
        frase += ' ' + R('gv_fin_pila', { orden: S.visit.join(' → ') });
        if (S.sobrantes) frase += ' ' + R('gv_sobran', { n: S.sobrantes });
      }
    } else {
      S.front.sort((a, b) => a.d! - b.d! || orden.get(a.id)! - orden.get(b.id)!);
      const f = S.front.shift()!;
      v = f.id;
      S.cerrados.add(v);
      S.visit.push(v);
      const cambios: string[] = [];
      for (const x of vecinos(v)) {
        if (S.cerrados.has(x.id)) continue;
        const nd = S.dist[v]! + x.w;
        const antes = S.dist[x.id];
        if (antes === undefined) {
          S.dist[x.id] = nd; S.padre[x.id] = v; S.front.push(ficha(x.id, { d: nd }));
          cambios.push(R('gv_dij_nuevo', { x: x.id, d: nd }));
        } else if (nd < antes) {
          S.dist[x.id] = nd; S.padre[x.id] = v;
          const en = S.front.find((q) => q.id === x.id);
          if (en) en.d = nd;
          cambios.push(R('gv_dij_mejora', { x: x.id, a: antes, b: nd }));
        }
      }
      S.front.sort((a, b) => a.d! - b.d! || orden.get(a.id)! - orden.get(b.id)!);
      frase = R('gv_sale_prio', { id: v, d: S.dist[v]! }) + ' ' + (cambios.length ? R('gv_dij_cambios', { lista: cambios.join(', ') }) : R('gv_dij_sin'));
      if (!S.front.length) { S.fin = true; frase += ' ' + R('gv_fin_prio', { orden: S.visit.join(' → ') }); }
    }
    S.actual = v;
    ordenes[algo] = [...S.visit];
    const [ox, oy] = posNodo(v);
    void onda(motor, capa, ox, oy, L.r, 30).catch(() => undefined);
    pintar();
    decir(frase);
    await motor.dormir(450);
  }

  async function tocaNodo(id: string): Promise<void> {
    if (S.esperando) { await responder(id, nodosSvg[id]?.c); return; }
    await empezar(id, true);
  }

  async function tocaFicha(f: Ficha): Promise<void> {
    if (S.esperando) { await responder(f.id, fichas.get(f.uid)?.querySelector('rect') ?? undefined); return; }
    instante();
    narrar(`gv_ficha_${ESTRUCTURA[algo]}`, { id: f.id });
  }

  async function responder(id: string, el?: Element): Promise<void> {
    const q = S.esperando;
    if (!q) return;
    S.esperando = null;
    if (id === q.resp) { veredicto = R('gv_reto_ok'); pintar(); await visitarYa(); return; }
    if (el) destello(el, 'm-agitar', 380);
    await motor.dormir(380);
    veredicto = R('gv_reto_fallo', { id: q.resp, regla: R(`gv_regla_${ESTRUCTURA[algo]}`) });
    pintar();
    await visitarYa();
  }

  /* ----------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    S = nuevo();
    fichas.clear();
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: (): PasoGuion[] => [{ accion: 'empezar', arg: G.origen }, ...G.nodos.map((): PasoGuion => ({ accion: 'visitar' }))],
    mando: () => mando,
    acciones: {
      empezar: async (id) => empezar(String(id ?? G.origen)),
      // En el guion, visitar nunca pide adivinar: el reto es del usuario.
      visitar: async () => { const r = reto; reto = false; await visitar(); reto = r; },
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'algo', etiqueta: R('gv_ctl_algo'), valor: algo, envolver: true,
      opciones: [{ id: 'bfs', etiqueta: R('gv_op_bfs') }, { id: 'dfs', etiqueta: R('gv_op_dfs') }, { id: 'dij', etiqueta: R('gv_op_dij') }],
      alCambiar(v) { algo = v as Algo; },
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
      { id: 'visitar', etiqueta: R('gv_btn_visitar'), icono: 'paso', alPulsar: () => guion.tocar(visitar) },
      {
        id: 'reto', etiqueta: R('gv_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.esperando) { S.esperando = null; pintar(); }
          narrar(reto ? 'gv_reto_on' : 'gv_reto_off');
        }),
      },
    ],
  });
  mando.boton('reto')?.setAttribute('aria-pressed', 'false');

  cerrarPieza(contenedor, p);
  if (marco.W()) dibujar();
  void origen;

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

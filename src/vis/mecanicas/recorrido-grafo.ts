/**
 * Mecánica «recorrido-grafo»: BFS, DFS y Dijkstra sobre un grafo fijo, con la frontera dibujada.
 *
 * Lo que distingue a los tres algoritmos no es el grafo sino QUÉ ESTRUCTURA GUARDA LO PENDIENTE:
 * una cola (anchura), una pila (profundidad) o una cola de prioridad (menor coste). Por eso la
 * frontera se dibuja aparte, al lado, y cambia de forma al cambiar de algoritmo. El visitante elige
 * el origen tocando un nodo (o con Intro desde el teclado).
 *
 * Se simula el algoritmo de verdad; la ficha aporta el grafo (`nodos`, `aristas` con peso) y los rótulos.
 */

import { crearMando, type Control } from '../controles';
import type { Visualizacion } from '../lenguaje';
import { nodo } from '../lenguaje';
import { caja, cerrarPieza, circulo, crearMarco, lector, linea, texto, type ParamsBase } from './marco';

export interface ParametrosGrafo extends ParamsBase {
  rotulos: Record<string, string>;
  nodos: Array<{ id: string; etiqueta: string; x: number; y: number }>;
  aristas: Array<{ de: string; a: string; peso: number }>;
  origen: string;
  algoritmos: Array<{ id: 'bfs' | 'dfs' | 'dijkstra'; etiqueta: string }>;
}

interface Frame {
  actual: string | null;
  hechos: string[];
  frontera: Array<{ id: string; d?: number }>;
  descubiertos: Set<string>;
  arbol: Record<string, string>;
  dist?: Record<string, number>;
  clave: string;
  vars: Record<string, string | number>;
}

/** Alto del dibujo del grafo en pantallas estrechas; debajo van los paneles. */
const GH_MOVIL = 270;

export function crearRecorridoGrafo(contenedor: HTMLElement, p: ParametrosGrafo): Visualizacion {
  const R = lector(p.rotulos);
  const nombre = (id: string): string => p.nodos.find((n) => n.id === id)?.etiqueta ?? id;
  const orden = new Map(p.nodos.map((n, i) => [n.id, i]));
  const vecinosDe = (id: string): Array<{ id: string; peso: number }> =>
    p.aristas
      .filter((e) => e.de === id || e.a === id)
      .map((e) => ({ id: e.de === id ? e.a : e.de, peso: e.peso }))
      .sort((a, b) => orden.get(a.id)! - orden.get(b.id)!);
  const lista = (ids: string[]): string => (ids.length ? ids.map(nombre).join(', ') : R('ninguno'));

  let algo = p.algoritmos[0]!;
  let origen = p.origen;
  let frames: Frame[] = [];
  let indice = 0;

  function simular(): Frame[] {
    const out: Frame[] = [];
    const hechos: string[] = [];
    const arbol: Record<string, string> = {};
    const descubiertos = new Set<string>([origen]);
    const foto = (actual: string | null, frontera: Frame['frontera'], clave: string, vars: Frame['vars'], dist?: Record<string, number>): void => {
      out.push({ actual, hechos: hechos.slice(), frontera: frontera.map((f) => ({ ...f })), descubiertos: new Set(descubiertos), arbol: { ...arbol }, dist: dist ? { ...dist } : undefined, clave, vars });
    };

    if (algo.id === 'bfs') {
      const cola = [origen];
      foto(null, cola.map((id) => ({ id })), 'bfs_ini', { o: nombre(origen) });
      while (cola.length) {
        const v = cola.shift()!;
        hechos.push(v);
        const nuevos = vecinosDe(v).map((x) => x.id).filter((x) => !descubiertos.has(x));
        for (const x of nuevos) { descubiertos.add(x); arbol[x] = v; cola.push(x); }
        foto(v, cola.map((id) => ({ id })), nuevos.length ? 'bfs_saca' : 'bfs_sin', { v: nombre(v), k: hechos.length, nuevos: lista(nuevos) });
      }
      foto(null, [], 'bfs_fin', { n: hechos.length });
    } else if (algo.id === 'dfs') {
      const pila: string[] = [origen];
      const visto = new Set<string>([origen]);
      hechos.push(origen);
      foto(origen, pila.map((id) => ({ id })), 'dfs_ini', { o: nombre(origen) });
      while (pila.length) {
        const v = pila[pila.length - 1]!;
        const sig = vecinosDe(v).find((x) => !visto.has(x.id));
        if (sig) {
          visto.add(sig.id); hechos.push(sig.id); arbol[sig.id] = v; descubiertos.add(sig.id); pila.push(sig.id);
          foto(sig.id, pila.map((id) => ({ id })), 'dfs_baja', { v: nombre(sig.id), u: nombre(v), k: hechos.length });
        } else {
          pila.pop();
          const u = pila[pila.length - 1];
          foto(u ?? null, pila.map((id) => ({ id })), u ? 'dfs_vuelve' : 'dfs_fin_pila', { v: nombre(v), u: u ? nombre(u) : '', n: hechos.length });
        }
      }
    } else {
      const dist: Record<string, number> = { [origen]: 0 };
      const pend = new Set<string>([origen]);
      const cerrados = new Set<string>();
      const cola = (): Frame['frontera'] => [...pend].map((id) => ({ id, d: dist[id]! })).sort((a, b) => a.d! - b.d! || orden.get(a.id)! - orden.get(b.id)!);
      foto(null, cola(), 'dij_ini', { o: nombre(origen) }, dist);
      while (pend.size) {
        const v = cola()[0]!.id;
        pend.delete(v);
        cerrados.add(v);
        hechos.push(v);
        const cambios: string[] = [];
        for (const x of vecinosDe(v)) {
          if (cerrados.has(x.id)) continue;
          const nd = dist[v]! + x.peso;
          if (dist[x.id] == null || nd < dist[x.id]!) {
            dist[x.id] = nd; arbol[x.id] = v; pend.add(x.id); descubiertos.add(x.id);
            cambios.push(`${nombre(x.id)}=${nd}`);
          }
        }
        foto(v, cola(), cambios.length ? 'dij_saca' : 'dij_sin', { v: nombre(v), d: dist[v]!, cambios: cambios.join(', ') }, dist);
      }
      foto(null, [], 'dij_fin', { n: hechos.length }, dist);
    }
    return out;
  }
  frames = simular();

  /* ----------------------------------------------------------- dibujo -- */
  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => {
      if (!est) return Math.min(380, Math.max(320, Math.round(a * 0.38)));
      // Con la pantalla estrecha los paneles van debajo: el alto sale de las filas de fichas que caben.
      const filas = Math.ceil(p.nodos.length / Math.max(1, Math.floor((a - 16) / 50)));
      return GH_MOVIL + 4 + 2 * (30 + filas * 30) + 8;
    },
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
    const est = marco.estrecho();
    const gw = est ? W : Math.round(W * 0.6);
    const gh = est ? GH_MOVIL : H;
    const pad = 26;
    const pos = (n: { x: number; y: number }): [number, number] => [pad + (n.x / 100) * (gw - 2 * pad), pad + (n.y / 100) * (gh - 2 * pad)];
    const P = new Map(p.nodos.map((n) => [n.id, pos(n)]));
    const R0 = 15;

    // aristas
    const arbolSet = new Set(Object.entries(f.arbol).flatMap(([h, pa]) => [`${h}>${pa}`, `${pa}>${h}`]));
    for (const e of p.aristas) {
      const [x1, y1] = P.get(e.de)!;
      const [x2, y2] = P.get(e.a)!;
      const enArbol = arbolSet.has(`${e.de}>${e.a}`);
      const l = linea(g, x1, y1, x2, y2, `d-enlace${enArbol ? ' on' : ''}`, { 'stroke-width': enArbol ? 3 : 1.5 });
      l.setAttribute('aria-hidden', 'true');
    }
    if (algo.id === 'dijkstra') {
      // Cada peso busca un sitio libre a lo largo de su arista, esquivando nodos y otros pesos.
      type Rc = [number, number, number, number];
      const ocupados: Rc[] = [];
      for (const [x, y] of P.values()) ocupados.push([x - R0 - 3, y - R0 - 3, x + R0 + 3, y + R0 + 3 + 16]);
      const choca = (r: Rc): boolean => ocupados.some((o) => r[0] < o[2] && o[0] < r[2] && r[1] < o[3] && o[1] < r[3]);
      for (const e of p.aristas) {
        const [x1, y1] = P.get(e.de)!;
        const [x2, y2] = P.get(e.a)!;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        let colocado = false;
        for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.28, 0.72, 0.22, 0.78]) {
          for (const off of [0, 8, -8, 14, -14]) {
            const cx = x1 + dx * t + nx * off;
            const cy = y1 + dy * t + ny * off;
            const hw = 3 + 3.6 * String(e.peso).length;
            const r: Rc = [cx - hw, cy - 8, cx + hw, cy + 8];
            if (colocado || choca(r)) continue;
            ocupados.push(r);
            texto(g, cx, cy, String(e.peso), 'd-sub d-halo d-cab');
            colocado = true;
          }
        }
        if (!colocado) texto(g, (x1 + x2) / 2, (y1 + y2) / 2, String(e.peso), 'd-sub d-halo d-cab');
      }
    }
    // nodos
    for (const n of p.nodos) {
      const [x, y] = P.get(n.id)!;
      const hecho = f.hechos.includes(n.id);
      const enFrontera = f.frontera.some((q) => q.id === n.id);
      let clase = 'forma';
      if (n.id === f.actual) clase += ' mq-on';
      else if (hecho) clase += ' mq-ok';
      else if (enFrontera) clase += ' mq-borde';
      const gn = nodo('g', { class: 'mq-nodo', tabindex: 0, role: 'button', 'aria-label': R('aria_origen', { v: n.etiqueta }) });
      if (n.id === origen) circulo(gn, x, y, R0 + 5, 'mq-origen');
      circulo(gn, x, y, R0, clase);
      texto(gn, x, y, n.etiqueta, 'd-rotulo');
      const k = f.hechos.indexOf(n.id);
      if (algo.id === 'dijkstra') {
        const d = f.dist?.[n.id];
        if (d != null) texto(gn, x, y + R0 + 11, String(d), 'd-sub d-cab d-halo');
      } else if (k >= 0) {
        texto(gn, x, y + R0 + 11, String(k + 1), 'd-sub d-cab d-halo');
      }
      gn.addEventListener('click', () => cambiarOrigen(n.id));
      gn.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); cambiarOrigen(n.id); }
      });
      g.append(gn);
    }

    // paneles: frontera y orden de visita
    const px = est ? 8 : gw + 6;
    const pw = est ? W - 16 : W - gw - 14;
    const chipW = algo.id === 'dijkstra' ? 46 : 32;
    const chipH = 26;
    const porFila = Math.max(1, Math.floor(pw / (chipW + 4)));
    let y = est ? gh + 4 : 14;
    const panel = (titulo: string, chips: string[], resalta: number): void => {
      texto(g, px, y + 8, titulo, 'd-sub d-cab', 'start');
      y += 22;
      if (!chips.length) { texto(g, px, y + 10, R('vacia'), 'd-sub', 'start'); y += chipH + 6; return; }
      chips.forEach((c, k) => {
        const cx = px + (k % porFila) * (chipW + 4);
        const cy = y + Math.floor(k / porFila) * (chipH + 4);
        caja(g, cx, cy, chipW, chipH, `forma${k === resalta ? ' mq-on' : ''}`, 6);
        texto(g, cx + chipW / 2, cy + chipH / 2, c, 'd-sub d-cab');
      });
      y += Math.ceil(chips.length / porFila) * (chipH + 4) + 8;
    };
    const tituloFr = algo.id === 'bfs' ? R('frontera_cola') : algo.id === 'dfs' ? R('frontera_pila') : R('frontera_prio');
    const chipsFr = f.frontera.map((q) => (q.d != null ? `${nombre(q.id)}:${q.d}` : nombre(q.id)));
    panel(tituloFr, chipsFr, algo.id === 'dfs' ? chipsFr.length - 1 : 0);
    panel(R('visitados'), f.hechos.map(nombre), f.hechos.length - 1);
  }

  function cambiarOrigen(id: string): void {
    if (id === origen) return;
    origen = id;
    frames = simular();
    mando.ir(0);
    mando.refrescar();
  }

  function narracion(i: number): string {
    const f = frames[Math.min(i, frames.length - 1)]!;
    const base = R(f.clave, f.vars);
    return i === 0 ? `${base} ${R('pista')}` : base;
  }

  const controles: Control[] = [{
    tipo: 'opciones', id: 'algoritmo', etiqueta: R('ctl_algoritmo'),
    opciones: p.algoritmos.map((a) => ({ id: a.id, etiqueta: a.etiqueta })), valor: algo.id,
    alCambiar(v) { algo = p.algoritmos.find((a) => a.id === v)!; frames = simular(); mando.ir(0); mando.refrescar(); },
  }];
  const mando = crearMando(contenedor, { total: () => frames.length, ir: dibujar, texto: narracion, controles, intervalo: 1400 });
  cerrarPieza(contenedor, p);
  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

/**
 * Mecánica «indexacion-geoespacial»: buscar lo más cercano sin comparar con todos.
 *
 * Un mapa cubierto de hexágonos (como H3), conductores repartidos por él y un cliente que se coloca
 * tocando el mapa o arrastrándolo. La búsqueda por índice solo mira los conductores de la celda del
 * cliente —y, si se activa, de las contiguas—; la de fuerza bruta mira a todos. El contador compara
 * el trabajo de las dos y el mapa enseña el fallo clásico: el conductor más próximo puede estar al
 * otro lado del borde de la celda, y entonces el índice se lo pierde.
 *
 * La posición inicial del cliente no es arbitraria: se busca una donde ese fallo ocurra con la
 * resolución media y desaparezca al mirar las celdas vecinas, que es lo que hay que ver.
 */

import { crearMando, type Control, type Mando } from '../controles';
import type { Visualizacion } from '../lenguaje';
import { nodo } from '../lenguaje';
import { ancho, caja, cerrarPieza, circulo, crearMarco, envolver, lector, texto, type ParamsBase } from './marco';

export interface ParametrosGeo extends ParamsBase {
  rotulos: Record<string, string>;
  /** Cuántos conductores hay en cada paso del botón «más conductores». */
  conductores: number[];
  /** Resoluciones: tamaño de la celda como fracción del ancho del mapa. */
  resoluciones: Array<{ id: string; etiqueta: string; celda: number }>;
}

const RAIZ3 = Math.sqrt(3);
const VECINOS: Array<[number, number]> = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
/** Posiciones (0–1) de los conductores, siempre las mismas: el mapa no cambia al mover el cliente. */
const SEMILLA = (() => {
  let a = 987654;
  const rng = (): number => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return ((a >>> 0) % 100000) / 100000; };
  return Array.from({ length: 640 }, () => [rng(), rng()] as const);
})();

function aHex(x: number, y: number, s: number): [number, number] {
  const q = ((RAIZ3 / 3) * x - y / 3) / s;
  const r = ((2 / 3) * y) / s;
  const c = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  const rc = Math.round(c);
  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const dc = Math.abs(rc - c);
  if (dq > dr && dq > dc) rq = -rr - rc;
  else if (dr > dc) rr = -rq - rc;
  return [rq, rr];
}
const centro = (q: number, r: number, s: number): [number, number] => [s * RAIZ3 * (q + r / 2), s * 1.5 * r];
const poligono = (cx: number, cy: number, s: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${i ? 'L' : 'M'}${(cx + s * Math.cos(a)).toFixed(1)},${(cy + s * Math.sin(a)).toFixed(1)}`;
  }).join(' ') + ' Z';

export function crearIndexacionGeo(contenedor: HTMLElement, p: ParametrosGeo): Visualizacion {
  const R = lector(p.rotulos);
  let resolucion = p.resoluciones[1] ?? p.resoluciones[0]!;
  let vecinas = false;
  let paso = 1;
  let n = p.conductores[paso] ?? 60;
  let cliente: [number, number] = [0.5, 0.5];
  let mando: Mando;

  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => (est ? 360 : Math.min(360, Math.max(300, Math.round(a * 0.42)))),
    dibujar: () => dibujar(),
  });

  /** Resultado de buscar con la configuración actual. */
  function buscar(W: number, H: number, s: number, cli: [number, number], vec: boolean, total: number) {
    const o: [number, number] = [s * 0.3, s * 0.2];
    const cx = cli[0] * W;
    const cy = cli[1] * H;
    const [q0, r0] = aHex(cx - o[0], cy - o[1], s);
    const celdas = [[q0, r0] as [number, number], ...(vec ? VECINOS.map(([dq, dr]) => [q0 + dq, r0 + dr] as [number, number]) : [])];
    const clave = new Set(celdas.map(([q, r]) => `${q},${r}`));
    const drivers = SEMILLA.slice(0, total).map(([x, y], i) => ({ i, x: x * W, y: y * H }));
    const dentro = drivers.filter((d) => { const [q, r] = aHex(d.x - o[0], d.y - o[1], s); return clave.has(`${q},${r}`); });
    const dist = (d: { x: number; y: number }): number => Math.hypot(d.x - cx, d.y - cy);
    const real = drivers.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    const hallado = dentro.length ? dentro.reduce((a, b) => (dist(b) < dist(a) ? b : a)) : null;
    return { o, celdas, drivers, dentro, real, hallado, q0, r0 };
  }

  /** Posición inicial donde el borde engaña con la resolución media y sin vecinas. */
  function elegirInicio(W: number, H: number): void {
    const media = p.resoluciones[1] ?? p.resoluciones[0]!;
    const s = media.celda * W;
    for (let k = 0; k < 400; k++) {
      const c: [number, number] = [0.2 + SEMILLA[k]![0] * 0.6, 0.25 + SEMILLA[k]![1] * 0.5];
      const sin = buscar(W, H, s, c, false, n);
      const con = buscar(W, H, s, c, true, n);
      if (sin.dentro.length >= 1 && sin.hallado?.i !== sin.real.i && con.hallado?.i === con.real.i) { cliente = c; return; }
    }
  }
  
  /* ---------------------------------------------------------- dibujo -- */
  let arrastrando = false;
  let inicioElegido = false;

  function dibujar(): void {
    if (!marco.W()) return;
    const g = marco.capa;
    g.replaceChildren();
    const W = marco.W();
    const H = marco.H();
    if (!inicioElegido) { inicioElegido = true; elegirInicio(W, H); }
    const s = resolucion.celda * W;
    const b = buscar(W, H, s, cliente, vecinas, n);

    // rejilla completa en un solo trazo
    let ruta = '';
    for (let r = -2; r <= Math.ceil(H / (1.5 * s)) + 2; r++) {
      for (let q = Math.floor(-r / 2) - 2; q <= Math.ceil(W / (RAIZ3 * s)) + 2; q++) {
        const [x, y] = centro(q, r, s);
        if (x + b.o[0] < -s || x + b.o[0] > W + s || y + b.o[1] < -s || y + b.o[1] > H + s) continue;
        ruta += poligono(x + b.o[0], y + b.o[1], s);
      }
    }
    g.append(nodo('path', { d: ruta, class: 'mq-hex' }));
    // celdas consultadas
    b.celdas.forEach(([q, r], k) => {
      const [x, y] = centro(q, r, s);
      g.append(nodo('path', { d: poligono(x + b.o[0], y + b.o[1], s), class: k === 0 ? 'mq-hex-cliente' : 'mq-hex-vecina' }));
    });
    // conductores
    const enIndice = new Set(b.dentro.map((d) => d.i));
    for (const d of b.drivers) circulo(g, d.x, d.y, 4, enIndice.has(d.i) ? 'mq-conductor mq-ok-punto' : 'mq-conductor');
    // el más cercano de verdad, siempre marcado
    const perdido = !b.hallado || b.hallado.i !== b.real.i;
    circulo(g, b.real.x, b.real.y, 9, `mq-real${perdido ? ' mq-real-perdido' : ''}`);
    const cx = cliente[0] * W;
    const cy = cliente[1] * H;
    g.append(nodo('line', { x1: cx, y1: cy, x2: b.real.x, y2: b.real.y, class: `d-enlace${perdido ? ' punteado' : ' on'}`, 'stroke-width': 2 }));

    // el cliente: objetivo táctil de 26 px
    const ccl = nodo('g', { class: 'mq-nodo mq-cliente', tabindex: 0, role: 'button', 'aria-label': R('geo_cliente_aria') });
    circulo(ccl, cx, cy, 13, 'forma mq-on');
    circulo(ccl, cx, cy, 4, 'mq-cliente-punto');
    ccl.addEventListener('keydown', (e) => {
      const paso2 = 0.03;
      const k = (e as KeyboardEvent).key;
      const d: Record<string, [number, number]> = { ArrowLeft: [-paso2, 0], ArrowRight: [paso2, 0], ArrowUp: [0, -paso2], ArrowDown: [0, paso2] };
      if (!d[k]) return;
      e.preventDefault();
      e.stopPropagation();
      colocar(Math.min(1, Math.max(0, cliente[0] + d[k]![0])), Math.min(1, Math.max(0, cliente[1] + d[k]![1])));
    });
    g.append(ccl);

    // marcadores de texto
    const l1 = R('geo_fuerza', { n });
    const l2 = R(vecinas ? 'geo_indice_vec' : 'geo_indice', { k: b.dentro.length });
    const l3 = perdido ? R('geo_pierde') : R('geo_acierta');
    // Cada línea lleva detrás un fondo suave: los rótulos no se pierden sobre los puntos del mapa.
    const linea = (l: string, y: number): void => {
      caja(g, 4, y - 10, ancho(l, 13, 600) + 8, 20, 'mq-fondo-texto', 5);
      texto(g, 8, y, l, 'd-sub d-cab d-halo', 'start');
    };
    let y = 14;
    for (const l of [...envolver(l1, W - 16, 13), ...envolver(l2, W - 16, 13)]) { linea(l, y); y += 17; }
    const ls = envolver(l3, W - 16, 13);
    ls.forEach((l, k) => linea(l, H - 12 - (ls.length - 1 - k) * 17));
  }

  function colocar(x: number, y: number): void {
    cliente = [x, y];
    inicioElegido = true;
    dibujar();
    resumir();
  }

  function resumir(): void {
    const W = marco.W() || 700;
    const H = marco.H() || 300;
    const b = buscar(W, H, resolucion.celda * W, cliente, vecinas, n);
    const perdido = !b.hallado || b.hallado.i !== b.real.i;
    mando?.anunciar(R('geo_resumen', { n, k: b.dentro.length, estado: perdido ? R('geo_pierde') : R('geo_acierta') }));
  }

  marco.svg.classList.add('mq-mapa');
  // tocar o arrastrar en el mapa coloca al cliente
  const aPunto = (ev: PointerEvent): void => {
    const r = marco.svg.getBoundingClientRect();
    if (!r.width) return;
    colocar(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)));
  };
  marco.svg.addEventListener('pointerdown', (ev) => { arrastrando = true; marco.svg.setPointerCapture(ev.pointerId); aPunto(ev); });
  marco.svg.addEventListener('pointermove', (ev) => { if (arrastrando) aPunto(ev); });
  const suelta = (): void => { arrastrando = false; };
  marco.svg.addEventListener('pointerup', suelta);
  marco.svg.addEventListener('pointercancel', suelta);

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'resolucion', etiqueta: R('ctl_resolucion'),
      opciones: p.resoluciones.map((r) => ({ id: r.id, etiqueta: r.etiqueta })), valor: resolucion.id,
      alCambiar(v) { resolucion = p.resoluciones.find((r) => r.id === v)!; dibujar(); resumir(); },
    },
    {
      tipo: 'opciones', id: 'vecinas', etiqueta: R('ctl_vecinas'),
      opciones: [{ id: 'no', etiqueta: R('vec_no') }, { id: 'si', etiqueta: R('vec_si') }], valor: 'no',
      alCambiar(v) { vecinas = v === 'si'; dibujar(); resumir(); },
    },
  ];
  mando = crearMando(contenedor, {
    total: () => 0, ir: () => undefined, texto: () => '', controles,
    acciones: [{
      etiqueta: R('acc_mas'),
      alPulsar() { paso = (paso + 1) % p.conductores.length; n = p.conductores[paso]!; dibujar(); resumir(); },
    }],
  });
  requestAnimationFrame(() => { dibujar(); resumir(); });
  cerrarPieza(contenedor, p);

  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

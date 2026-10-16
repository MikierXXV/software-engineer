/**
 * Mecánica «tabla-hash-viva»: claves que pasan por una función de hash hasta su casilla.
 *
 * La clave siguiente se toca para insertarla: viaja hasta la caja «hash», recibe el número de su casilla y
 * se sienta al final de su cadena. Una función mala, o pocas casillas, hacen que las cadenas crezcan, y
 * eso se ve (y se mide) al buscar: tocar una clave guardada la busca recorriendo su cadena, paso a paso.
 * En modo reto hay que adivinar en qué casilla cae la clave antes de que lo diga la función.
 *
 * Los nodos de las cadenas son PERSISTENTES: viven mientras la clave está en la tabla y su posición se
 * declara (`colocar`); el movimiento lo hace la transición CSS. Pieza propia porque lo que enseña
 * (cadenas, colisiones, coste de buscar) necesita ver las claves y las casillas a la vez.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosTablaHashViva extends ParamsBase {
  rotulos: Record<string, string>;
  /** Cuántas casillas puede tener la tabla (a elegir). */
  casillas: number[];
  /** Las claves que se van insertando, por orden. */
  claves: string[];
  guion: PasoGuion[];
}

interface Item { id: string; k: string }
interface NodoVivo { g: SVGGElement; r: SVGRectElement; t: SVGTextElement }

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };
/** Mínimo táctil con margen, en píxeles de pantalla (lenguaje.ts: 24 + 5 %). */
const TACTIL_PX = 25.5;
/** A partir de esta longitud una cadena se marca: buscar ahí ya se parece a recorrer una lista. */
const CADENA_LARGA = 4;

function hashDe(clave: string, m: number, funcion: string): number {
  if (funcion === 'mala') return clave.length % m;
  let h = 7;
  for (const ch of clave) h = (h * 31 + ch.charCodeAt(0)) % 1000003;
  return h % m;
}

export function crearTablaHashViva(contenedor: HTMLElement, p: ParametrosTablaHashViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let funcion = 'buena';
  let m = p.casillas[0] ?? 8;
  let reto = false;
  const nuevoEstado = () => ({
    cubos: Array.from({ length: m }, () => [] as Item[]),
    sig: 0, uid: 0, colisiones: 0, ultimaBusqueda: -1,
    retoA: 0, retoT: 0,
    esperando: null as { k: string; i: number } | null,
    marca: null as { cubo: number; hasta: number; hallado: boolean } | null,
    ultima: null as Item | null,
  });
  let S = nuevoEstado();

  /* ------------------------------------------------------------ marco y geometría -- */

  let svg: SVGSVGElement;
  let capa: SVGGElement;
  let s = 1;
  let L: ReturnType<typeof layout>;
  const nodos = new Map<string, NodoVivo>();

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'ocupadas', etiqueta: R('th_m_ocupadas'), barra: true },
    { id: 'colisiones', etiqueta: R('th_m_colisiones') },
    { id: 'cadena', etiqueta: R('th_m_cadena') },
    { id: 'busqueda', etiqueta: R('th_m_busqueda') },
  ]);

  function layout(estrecho: boolean, escala: number) {
    const h = Math.max(26, Math.ceil(TACTIL_PX / escala));
    if (!estrecho) {
      const y0 = 34;
      const pitch = (ANCHA.alto - y0 - 8) / m;
      return {
        estrecho, h: Math.min(h, pitch - 3), pitch, y0,
        clave: { x: 24, y: 150, w: 92, h: 46 }, hash: { x: 160, y: 150, w: 88, h: 52 },
        idx: { x: 300, w: 30 }, cadena: { x0: 350, w: 58, paso: 66 }, caja: ANCHA,
        tit: { clave: { x: 70, y: 112 }, hash: { x: 204, y: 112 }, casillas: { x: 300, y: 14 } },
      };
    }
    const y0 = 110;
    const pitch = (ESTRECHA.alto - y0 - 6) / m;
    return {
      estrecho, h: Math.min(h, pitch - 3), pitch, y0,
      clave: { x: 8, y: 58, w: 92, h: 46 }, hash: { x: 140, y: 58, w: 84, h: 52 },
      idx: { x: 8, w: 28 }, cadena: { x0: 46, w: 54, paso: 58 }, caja: ESTRECHA,
      tit: { clave: { x: 8, y: 14 }, hash: { x: 140, y: 14 }, casillas: { x: 8, y: 96 } },
    };
  }

  const yFila = (r: number): number => L.y0 + r * L.pitch + (L.pitch - L.h) / 2;
  const posNodo = (r: number, j: number) => ({ x: L.cadena.x0 + j * L.cadena.paso, y: yFila(r) });
  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();
  const instante = (): void => { svg.classList.toggle('m-instante', instanteAhora()); };

  let gFondo: SVGGElement;
  let gCadenas: SVGGElement;
  let gNodos: SVGGElement;
  let txtClave: SVGTextElement;
  let txtHash: SVGTextElement;
  let gClave: SVGGElement;
  let rectHash: SVGRectElement;
  const idxCasilla: SVGGElement[] = [];

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    s = e.s;
    L = layout(e.estrecho, s);
    capa = e.g;
    nodos.clear();
    idxCasilla.length = 0;
    gFondo = nodo('g');
    gCadenas = nodo('g');
    gNodos = nodo('g');
    capa.append(gFondo, gCadenas, gNodos);

    // Títulos.
    const aT = L.estrecho ? 'start' : 'middle';
    texto(gFondo, L.tit.clave.x, L.tit.clave.y, R('th_t_clave'), 'm-txt m-tit', aT);
    texto(gFondo, L.tit.hash.x, L.tit.hash.y, R('th_t_hash'), 'm-txt m-tit', aT);
    texto(gFondo, L.tit.casillas.x, L.tit.casillas.y, R('th_t_casillas'), 'm-txt m-tit', L.estrecho ? 'start' : 'middle');

    // La clave siguiente: lo que se toca para insertar.
    const c = L.clave;
    gClave = nodo('g', { 'data-id': 'clave' });
    gClave.append(nodo('rect', { x: c.x - 4, y: c.y - c.h / 2 - 4, width: c.w + 8, height: c.h + 8, fill: 'transparent' }));
    gClave.append(nodo('rect', { x: c.x, y: c.y - c.h / 2, width: c.w, height: c.h, rx: 10, class: 'm-forma m-tinte m-ac m-enfasis' }));
    gClave.append(nodo('rect', { x: c.x - 4, y: c.y - c.h / 2 - 4, width: c.w + 8, height: c.h + 8, rx: 13, class: 'm-foco' }));
    txtClave = texto(gClave, c.x + c.w / 2, c.y + 1, '', 'm-txt m-neg m-mono');
    tocable(gClave, '', () => guion.tocar(insertar));
    gFondo.append(gClave);

    // La caja de la función.
    const h = L.hash;
    rectHash = nodo('rect', { x: h.x, y: h.y - h.h / 2, width: h.w, height: h.h, rx: 10, class: 'm-forma m-fino' });
    gFondo.append(rectHash);
    texto(gFondo, h.x + h.w / 2, h.y - 11, R('th_hash'), 'm-txt m-sec m-mono');
    txtHash = texto(gFondo, h.x + h.w / 2, h.y + 11, '', 'm-txt m-ac m-mono');
    // Del lugar de la clave a la caja de la función y de ahí a las casillas.
    gFondo.append(nodo('line', { x1: c.x + c.w, x2: h.x, y1: c.y, y2: h.y, class: 'm-linea m-fino m-disc' }));
    gFondo.append(nodo('line', { x1: h.x + h.w, x2: L.idx.x, y1: h.y, y2: L.y0 + (m * L.pitch) / 2, class: 'm-linea m-fino m-disc' }));

    // Las casillas.
    for (let r = 0; r < m; r++) {
      const y = yFila(r);
      const g = nodo('g', { 'data-id': `casilla${r}` });
      g.append(nodo('rect', { x: L.idx.x - 2, y: y - 2, width: L.idx.w + 4, height: L.h + 4, fill: 'transparent' }));
      g.append(nodo('rect', { x: L.idx.x, y, width: L.idx.w, height: L.h, rx: 6, class: 'm-forma m-fino' }));
      g.append(nodo('rect', { x: L.idx.x - 3, y: y - 3, width: L.idx.w + 6, height: L.h + 6, rx: 9, class: 'm-foco' }));
      texto(g, L.idx.x + L.idx.w / 2, y + L.h / 2 + 1, String(r), 'm-txt m-neg m-mono');
      // Solo es tocable cuando el reto pregunta; el resto del tiempo es un rótulo.
      g.addEventListener('click', () => { if (S.esperando) guion.tocar(() => responder(r)); });
      g.addEventListener('keydown', (ev) => {
        if (S.esperando && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.stopPropagation(); guion.tocar(() => responder(r)); }
      });
      gFondo.append(g);
      idxCasilla.push(g);
    }

    // Lo que ya estaba (tras un cambio de tamaño).
    S.cubos.forEach((cadena, r) => cadena.forEach((it, j) => crearNodo(it, posNodo(r, j), true)));
    pintar();
  }

  function crearNodo(it: Item, pos: { x: number; y: number }, quieto: boolean): NodoVivo {
    const g = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}` });
    const r = nodo('rect', { x: 0, y: 0, width: L.cadena.w, height: L.h, rx: 7, class: 'm-forma m-tinte m-ac' });
    g.append(r, nodo('rect', { x: -3, y: -3, width: L.cadena.w + 6, height: L.h + 6, rx: 10, class: 'm-foco' }));
    const t = texto(g, L.cadena.w / 2, L.h / 2 + 1, it.k, 'm-txt m-neg m-mono');
    tocable(g, R('th_aria_nodo', { k: it.k, i: cuboDe(it.id) }), () => guion.tocar(() => buscar(it.k)));
    colocar(g, pos.x, pos.y);
    gNodos.append(g);
    const v = { g, r, t };
    nodos.set(it.id, v);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => g.classList.remove('m-sin'));
    return v;
  }
  const cuboDe = (id: string): number => S.cubos.findIndex((c) => c.some((x) => x.id === id));

  /** Repinta todo lo que sale del estado: casillas, cadenas, marcas, medidores y teclas. */
  function pintar(): void {
    const sig = p.claves[S.sig];
    txtClave.textContent = sig ?? R('th_sin_claves_rotulo');
    gClave.setAttribute('aria-label', sig ? R('th_aria_clave', { k: sig }) : R('th_aria_sin_claves'));
    gClave.setAttribute('opacity', sig && !S.esperando ? '1' : '0.45');
    const armadas = S.esperando !== null;
    idxCasilla.forEach((g, r) => {
      const n = S.cubos[r]!.length;
      const rect = g.children[1] as SVGRectElement;
      const marcada = S.marca?.cubo === r;
      rect.setAttribute('class', `m-forma ${n >= CADENA_LARGA ? 'm-senal' : marcada ? 'm-actual' : n ? 'm-tinte m-ac' : armadas ? 'm-ac' : 'm-fino'}`);
      g.classList.toggle('m-tocable', armadas);
      g.classList.toggle('m-reto', armadas);
      if (armadas) {
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', R('th_aria_casilla', { i: r }));
      } else {
        g.removeAttribute('role');
        g.removeAttribute('tabindex');
        g.removeAttribute('aria-label');
      }
    });
    // Cadenas: la línea de cada casilla y las flechas entre nodos.
    gCadenas.replaceChildren();
    S.cubos.forEach((cadena, r) => {
      if (!cadena.length) return;
      const y = yFila(r) + L.h / 2;
      let xPrev = L.idx.x + L.idx.w;
      cadena.forEach((_, j) => {
        const x = posNodo(r, j).x;
        gCadenas.append(nodo('line', { x1: xPrev, x2: x, y1: y, y2: y, class: 'm-linea' }));
        xPrev = x + L.cadena.w;
      });
    });
    // Marcas de la última búsqueda.
    S.cubos.forEach((cadena, r) => cadena.forEach((it, j) => {
      const v = nodos.get(it.id);
      if (!v) return;
      const mk = S.marca;
      const estado = mk && mk.cubo === r ? (j === mk.hasta ? (mk.hallado ? 'hallado' : 'actual') : j < mk.hasta ? 'visto' : '') : '';
      v.r.setAttribute('class', `m-forma ${estado === 'hallado' ? 'm-visto' : estado === 'actual' ? 'm-tinte m-ac m-actual' : estado === 'visto' ? 'm-tinte m-ac m-fino' : 'm-tinte m-ac'}`);
      v.t.setAttribute('class', `m-txt m-neg m-mono${estado === 'hallado' ? ' m-sobre' : ''}`);
    }));
    // Medidores.
    const n = S.cubos.reduce((a, c) => a + c.length, 0);
    const ocup = S.cubos.filter((c) => c.length).length;
    const max = Math.max(0, ...S.cubos.map((c) => c.length));
    medidores.poner('ocupadas', R('th_m_ocupadas_v', { o: ocup, m }), ocup / m);
    medidores.poner('colisiones', String(S.colisiones));
    medidores.poner('cadena', String(max), undefined, max >= CADENA_LARGA);
    medidores.poner('busqueda', S.ultimaBusqueda < 0 ? '—' : R('th_m_busqueda_v', { p: S.ultimaBusqueda, n }));
  }

  /* ------------------------------------------------------------- operaciones -- */

  function reiniciarMarcas(): void { S.marca = null; txtHash.textContent = ''; rectHash.setAttribute('class', 'm-forma m-fino'); }

  async function insertar(): Promise<void> {
    if (S.esperando) return;
    instante();
    const k = p.claves[S.sig];
    if (k === undefined) { narrar('th_sin_claves'); return; }
    reiniciarMarcas();
    const i = hashDe(k, m, funcion);
    if (reto && !motor.rapido) {
      S.esperando = { k, i };
      pintar();
      narrar('th_reto_pregunta', { k });
      return;
    }
    await colocarClave(k, i, '');
  }

  async function responder(r: number): Promise<void> {
    const q = S.esperando;
    if (!q) return;
    S.esperando = null;
    S.retoT++;
    let previo: string;
    if (r === q.i) { S.retoA++; previo = R('th_reto_ok', { i: q.i }); } else {
      const g = idxCasilla[r];
      if (g) destello(g.children[1]!, 'm-agitar', 380);
      previo = R('th_reto_fallo', { i: q.i, k: q.k, r });
      await motor.dormir(380);
    }
    previo += ` ${R('th_reto_marcador', { a: S.retoA, t: S.retoT })} `;
    await colocarClave(q.k, q.i, previo);
  }

  async function colocarClave(k: string, i: number, previo: string): Promise<void> {
    instante();
    const it: Item = { id: `n${S.uid++}`, k };
    S.sig++;
    const c = L.clave;
    const v = crearNodo(it, { x: c.x + (c.w - L.cadena.w) / 2, y: c.y - L.h / 2 }, true);
    const h = L.hash;
    pintar();
    if (!instanteAhora()) await motor.dormir(34);
    v.g.classList.remove('m-sin');
    // Primero hasta la caja de la función…
    colocar(v.g, h.x + (h.w - L.cadena.w) / 2, h.y + h.h / 2 + 4);
    await motor.dormir(380);
    txtHash.textContent = `= ${i}`;
    rectHash.setAttribute('class', 'm-forma m-ac m-enfasis');
    destello(rectHash, 'm-rebote');
    await motor.dormir(380);
    // …y de ahí a su casilla.
    const antes = S.cubos[i]!.length;
    const pos = posNodo(i, antes);
    S.cubos[i]!.push(it);
    S.ultima = it;
    if (antes) S.colisiones++;
    S.marca = { cubo: i, hasta: antes, hallado: false };
    colocar(v.g, pos.x, pos.y);
    pintar();
    const largo = S.cubos[i]!.length >= CADENA_LARGA ? ` ${R('th_degenera', { n: S.cubos[i]!.length })}` : '';
    mando?.narrar(`${previo}${R(antes ? 'th_colision' : 'th_inserta', { k, i, n: antes })}${largo}`);
    await motor.dormir(440);
    destello(v.r, 'm-rebote');
  }

  async function buscar(k: string | undefined): Promise<void> {
    if (S.esperando) return;
    instante();
    const clave = k ?? S.ultima?.k;
    if (!clave) { narrar('th_busca_vacia'); return; }
    const i = hashDe(clave, m, funcion);
    const cadena = S.cubos[i]!;
    const donde = cadena.findIndex((x) => x.k === clave);
    const n = S.cubos.reduce((a, c) => a + c.length, 0);
    txtHash.textContent = `= ${i}`;
    rectHash.setAttribute('class', 'm-forma m-ac m-enfasis');
    S.marca = { cubo: i, hasta: -1, hallado: false };
    pintar();
    await motor.dormir(420);
    const ultimo = donde >= 0 ? donde : cadena.length - 1;
    for (let j = 0; j <= ultimo; j++) {
      S.marca = { cubo: i, hasta: j, hallado: donde === j };
      pintar();
      await motor.dormir(320);
    }
    const pasos = donde >= 0 ? donde + 1 : cadena.length;
    S.ultimaBusqueda = pasos;
    pintar();
    narrar(donde >= 0 ? 'th_busca' : 'th_busca_no', { k: clave, i, p: pasos, n });
  }

  /* --------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    S = nuevoEstado();
    nodos.clear();
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: p.guion,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar('th_intro', { m }); },
      // En el guion insertar nunca pide adivinar: el reto es del usuario.
      insertar: async () => { const r = reto; reto = false; await insertar(); reto = r; },
      buscar: async (k) => buscar(k === undefined ? undefined : String(k)),
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'funcion', etiqueta: R('th_ctl_funcion'), valor: funcion,
      opciones: [{ id: 'buena', etiqueta: R('th_f_buena') }, { id: 'mala', etiqueta: R('th_f_mala') }],
      alCambiar(v) { funcion = v; reto = false; mando?.boton('reto')?.setAttribute('aria-pressed', 'false'); },
    },
    {
      tipo: 'opciones', id: 'casillas', etiqueta: R('th_ctl_casillas'), valor: String(m),
      opciones: p.casillas.map((c) => ({ id: String(c), etiqueta: String(c) })),
      alCambiar(v) { m = Number(v); },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 2200,
    acciones: [
      { id: 'insertar', etiqueta: R('th_btn_insertar'), icono: 'sumar', alPulsar: () => guion.tocar(insertar) },
      { id: 'buscar', etiqueta: R('th_btn_buscar'), icono: 'paso', alPulsar: () => guion.tocar(() => buscar(undefined)) },
      {
        id: 'reto', etiqueta: R('th_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.esperando) { S.esperando = null; pintar(); }
          narrar(reto ? 'th_reto_on' : 'th_reto_off');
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

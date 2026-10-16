/**
 * Mecánica «recursion-viva»: la pila de llamadas de factorial, que tú haces crecer y deshacer.
 *
 * Una recursión son DOS movimientos que el código esconde: bajar (cada llamada apila una caja y se queda
 * esperando) y subir (cuando llega el caso base, cada caja recibe el valor de la de encima, lo multiplica
 * y desaparece). Aquí el usuario hace de ordenador: toca el hueco libre para LLAMAR y la caja de la cima
 * para DEVOLVER, y la máquina le deja ver la regla que lo gobierna: una caja no puede devolver nada hasta
 * que la que llamó termina. Sin caso base solo se puede bajar, hasta que la pila se desborda.
 *
 * Las cajas son PERSISTENTES (una por llamada): su posición se declara con `colocar` y el movimiento lo
 * hace la transición CSS. El reto («¿qué devuelve esta llamada?») pide elegir el valor entre tres.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosRecursionViva extends ParamsBase {
  rotulos: Record<string, string>;
  /** Cuántas cajas caben en la pila antes del desbordamiento. */
  limite: number;
  /** El n de factorial al arrancar y el máximo que se puede elegir. */
  n: { inicial: number; max: number };
}

interface Caja { id: number; n: number; fase: 'nueva' | 'espera' | 'lista'; base: boolean; r: number | null; v: number | null }
interface Reto { id: number; valores: number[]; correcto: number }
interface Pieza { g: SVGGElement; rect: SVGRectElement; der: SVGTextElement; izq: SVGTextElement }

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 320 };
/** Mínimo táctil con margen, en píxeles de pantalla (lenguaje.ts: 24 + 5 %). */
const TACTIL_PX = 25.5;

/** El menos de un número negativo se escribe con el signo tipográfico. */
const num = (n: number): string => (n < 0 ? `−${-n}` : String(n));

export function crearRecursionViva(contenedor: HTMLElement, p: ParametrosRecursionViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let conBase = true;
  let nIni = p.n.inicial;
  let reto = false;
  const nuevo = () => ({
    cajas: [] as Caja[], uid: 0, rastro: [] as number[], resultado: null as number | null,
    desborda: false, terminada: false, esperando: null as Reto | null,
  });
  let S = nuevo();

  /* ------------------------------------------------------------ marco y geometría -- */

  let capa: SVGGElement;
  let s = 1;
  let L: ReturnType<typeof layout>;
  const piezas = new Map<number, Pieza>();
  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'profundidad', etiqueta: R('r_m_profundidad'), barra: true },
    { id: 'resultado', etiqueta: R('r_m_resultado') },
  ]);

  function layout(estrecho: boolean, escala: number) {
    const h = Math.max(26, Math.ceil(TACTIL_PX / escala));
    const paso = h + 4;
    if (!estrecho) {
      return {
        estrecho, h, paso, base: 266, x: 24, w: 240, tit: { x: 144, y: 286 },
        px: 300, pw: 390, y0: 24, hRama: 34, capRama2: 86, rama2: 96, tiles: { y: 148, h: 44, w: 104, paso: 114 },
        rastro: { ly: 218, y: 246, filas: 7, paso: 52 },
      };
    }
    return {
      estrecho, h, paso, base: 282, x: 8, w: 164, tit: { x: 90, y: 302 },
      px: 184, pw: 168, y0: 20, hRama: 28, capRama2: 74, rama2: 84, tiles: { y: 128, h: 40, w: 52, paso: 58 },
      rastro: { ly: 192, y: 216, filas: 3, paso: 56 },
    };
  }
  const yCaja = (k: number): number => L.base - 3 - L.h - k * L.paso;

  /** Con salto o movimiento reducido las piezas se colocan sin transición. */
  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();
  const instante = (): void => { svg.classList.toggle('m-instante', instanteAhora()); };

  let gFijo: SVGGElement;
  let gHueco: SVGGElement;
  let gPanel: SVGGElement;
  let ramaBase: SVGRectElement;
  let ramaRec: SVGRectElement;
  let marcoPila: SVGRectElement;

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    s = e.s;
    L = layout(e.estrecho, s);
    capa = e.g;
    piezas.clear();
    gFijo = nodo('g');
    capa.append(gFijo);
    // El suelo, el marco que se enciende al desbordar y el título.
    gFijo.append(nodo('line', { x1: L.x - 12, x2: L.x + L.w + 12, y1: L.base, y2: L.base, class: 'm-suelo' }));
    // Los huecos de la pila, todos: la capacidad se ve antes de llenarse.
    for (let k = 0; k < p.limite; k++) gFijo.append(nodo('rect', { x: L.x, y: yCaja(k), width: L.w, height: L.h, rx: 9, class: 'm-forma m-hueco m-fino m-disc' }));
    marcoPila = nodo('rect', { x: L.x - 8, y: yCaja(p.limite - 1) - 8, width: L.w + 16, height: L.base - yCaja(p.limite - 1) + 5, rx: 12, class: 'm-forma m-hueco m-senal m-disc' });
    marcoPila.setAttribute('visibility', 'hidden');
    gFijo.append(marcoPila);
    texto(gFijo, L.tit.x, L.tit.y, R(L.estrecho ? 'r_titulo_pila_corta' : 'r_titulo_pila', { limite: p.limite }), 'm-txt m-tit');
    // El panel de la derecha: las dos ramas de la función.
    const y = L.y0;
    texto(gFijo, L.px, y, R('r_cap_base'), 'm-txt m-sec', 'start');
    ramaBase = nodo('rect', { x: L.px, y: y + 10, width: L.pw, height: L.hRama, rx: 8, class: 'm-forma m-fino' });
    gFijo.append(ramaBase);
    texto(gFijo, L.px + 14, y + 10 + L.hRama / 2 + 1, conBase ? R(L.estrecho ? 'r_rama_base_corta' : 'r_rama_base') : R('r_rama_sin'), 'm-txt m-neg m-mono', 'start');
    texto(gFijo, L.px, L.capRama2, R('r_cap_rec'), 'm-txt m-sec', 'start');
    ramaRec = nodo('rect', { x: L.px, y: L.rama2, width: L.pw, height: L.hRama, rx: 8, class: 'm-forma m-fino' });
    gFijo.append(ramaRec);
    texto(gFijo, L.px + 14, L.rama2 + L.hRama / 2 + 1, R(L.estrecho ? 'r_rama_rec_corta' : 'r_rama_rec'), 'm-txt m-neg m-mono', 'start');
    gHueco = nodo('g');
    capa.append(gHueco);
    gPanel = nodo('g');
    capa.append(gPanel);
    S.cajas.forEach((c, k) => crearCaja(c, { x: L.x, y: yCaja(k) }, true));
    pintar();
  }

  /* ------------------------------------------------------------------- las cajas -- */

  const nombre = (c: Caja): string => R(L.estrecho ? 'r_llamada_corta' : 'r_llamada', { n: num(c.n) });

  function crearCaja(c: Caja, pos: { x: number; y: number }, quieto: boolean): Pieza {
    const g = nodo('g', { class: `m-it${quieto ? ' m-sin' : ''}` });
    const cuerpo = nodo('g', { class: 'm-cuerpo' });
    const rect = nodo('rect', { x: 0, y: 0, width: L.w, height: L.h, rx: 9, class: 'm-forma m-ac' });
    cuerpo.append(rect);
    const izq = texto(cuerpo, 12, L.h / 2 + 1, nombre(c), 'm-txt m-neg m-mono', 'start');
    const der = texto(cuerpo, L.w - 12, L.h / 2 + 1, '', 'm-txt m-sec m-mono', 'end');
    g.append(cuerpo, nodo('rect', { x: -3, y: -3, width: L.w + 6, height: L.h + 6, rx: 12, class: 'm-foco' }));
    tocable(g, nombre(c), () => guion.tocar(() => tocaCaja(c)));
    colocar(g, pos.x, pos.y);
    capa.append(g);
    const pz = { g, rect, der, izq };
    piezas.set(c.id, pz);
    if (quieto && !instanteAhora()) requestAnimationFrame(() => g.classList.remove('m-sin'));
    return pz;
  }

  const cima = (): Caja | undefined => S.cajas[S.cajas.length - 1];

  /** Estado → dibujo: textos de las cajas, hueco, ramas, tiles del reto, rastro y medidores. */
  function pintar(): void {
    S.cajas.forEach((c, k) => {
      const pz = piezas.get(c.id);
      if (!pz) return;
      pz.rect.setAttribute('class', `m-forma ${c.fase === 'nueva' ? 'm-ac' : c.fase === 'espera' ? 'm-tinte m-ac' : 'm-tinte m-senal'}`);
      pz.der.textContent = c.fase === 'espera' ? R('r_espera', { n: num(c.n) })
        : c.fase === 'lista' ? (c.base ? R('r_vale', { v: c.v! }) : R('r_lista', { n: c.n, r: c.r!, v: c.v! })) : '';
      const esCima = k === S.cajas.length - 1;
      pz.g.setAttribute('aria-label', `${nombre(c)}. ${esCima ? (c.fase === 'lista' ? R('r_aria_devolver') : R('r_aria_cima')) : R('r_aria_espera')}`);
    });
    // El hueco libre: tocarlo es llamar.
    gHueco.replaceChildren();
    if (S.cajas.length < p.limite && !S.desborda && !S.terminada) {
      const q = { x: L.x, y: yCaja(S.cajas.length) };
      const g = nodo('g');
      g.append(nodo('rect', { x: q.x, y: q.y, width: L.w, height: L.h, fill: 'transparent' }));
      g.append(nodo('rect', { x: q.x, y: q.y, width: L.w, height: L.h, rx: 9, class: 'm-forma m-hueco m-ac m-disc' }));
      g.append(nodo('rect', { x: q.x - 3, y: q.y - 3, width: L.w + 6, height: L.h + 6, rx: 12, class: 'm-foco' }));
      texto(g, q.x + L.w / 2, q.y + L.h / 2 + 1, R('r_hueco'), 'm-txt m-sec');
      tocable(g, R('r_aria_llamar'), () => guion.tocar(llamar));
      gHueco.append(g);
    }
    marcoPila.setAttribute('visibility', S.desborda ? 'visible' : 'hidden');
    // La rama que se ejecuta ahora.
    const c = cima();
    const hace = !c ? null : c.base ? 'base' : 'rec';
    ramaBase.setAttribute('class', `m-forma ${!conBase ? 'm-hueco m-fino m-disc' : hace === 'base' ? 'm-tinte m-senal' : 'm-fino'}`);
    ramaRec.setAttribute('class', `m-forma ${hace === 'rec' && !S.desborda ? 'm-tinte m-senal' : 'm-fino'}`);
    pintarPanel();
    const lleno = S.cajas.length >= p.limite;
    medidores.poner('profundidad', R('r_de', { k: S.cajas.length, max: p.limite }), S.cajas.length / p.limite, S.desborda || lleno);
    medidores.poner('resultado', S.resultado === null ? '—' : String(S.resultado));
  }

  /** Tiles del reto o aviso de desbordamiento, y el rastro de lo devuelto. */
  function pintarPanel(): void {
    gPanel.replaceChildren();
    const T = L.tiles;
    if (S.desborda) {
      gPanel.append(nodo('rect', { x: L.px, y: T.y, width: L.pw, height: T.h, rx: 10, class: 'm-forma m-hueco m-senal m-disc' }));
      texto(gPanel, L.px + L.pw / 2, T.y + T.h / 2 + 1, R(L.estrecho ? 'r_desbordamiento_corta' : 'r_desbordamiento'), 'm-txt m-neg');
    } else if (S.esperando) {
      const re = S.esperando;
      texto(gPanel, L.px, T.y - 12, R('r_elige'), 'm-txt m-sec', 'start');
      re.valores.forEach((v, k) => {
        const x = L.px + k * T.paso;
        const g = nodo('g');
        g.append(nodo('rect', { x, y: T.y, width: T.w, height: T.h, rx: 10, class: 'm-forma m-tinte m-ac m-enfasis' }));
        g.append(nodo('rect', { x: x - 3, y: T.y - 3, width: T.w + 6, height: T.h + 6, rx: 13, class: 'm-foco' }));
        texto(g, x + T.w / 2, T.y + T.h / 2 + 1, String(v), 'm-txt m-neg m-mono');
        tocable(g, R('r_aria_opcion', { v }), () => guion.tocar(() => tocaOpcion(re, v, g)));
        gPanel.append(g);
      });
    }
    // El rastro: lo que han ido devolviendo las llamadas, en orden.
    const r = L.rastro;
    texto(gPanel, L.px, r.ly, R('r_devuelven'), 'm-txt m-sec', 'start');
    if (!S.rastro.length) texto(gPanel, L.px, r.y, R('r_ninguna'), 'm-txt m-sec', 'start');
    S.rastro.forEach((v, k) => {
      const x = L.px + (k % r.filas) * r.paso;
      const y = r.y + Math.floor(k / r.filas) * 26;
      gPanel.append(nodo('rect', { x, y: y - 12, width: r.paso - 8, height: 24, rx: 7, class: 'm-forma m-tinte m-ac' }));
      texto(gPanel, x + (r.paso - 8) / 2, y + 1, String(v), 'm-txt m-neg m-mono');
    });
  }

  /* -------------------------------------------------------------- operaciones -- */

  async function llamar(): Promise<void> {
    if (S.esperando) return;
    instante();
    if (S.desborda) { narrar('r_desbordada'); return; }
    if (S.terminada) { narrar('r_terminada'); return; }
    const alto = cima();
    if (alto && alto.fase === 'lista') {
      narrar('r_ya', { n: num(alto.n), v: alto.v! });
      const pz = piezas.get(alto.id);
      if (pz) destello(pz.rect, 'm-agitar', 380);
      return;
    }
    const n = alto ? alto.n - 1 : nIni;
    if (S.cajas.length >= p.limite) {
      S.desborda = true;
      pintar();
      destello(marcoPila, 'm-agitar', 420);
      narrar('r_desborda', { n: num(n), limite: p.limite });
      await motor.dormir(420);
      return;
    }
    const c: Caja = { id: S.uid++, n, fase: 'nueva', base: conBase && n === 0, r: null, v: null };
    if (c.base) { c.fase = 'lista'; c.v = 1; }
    const k = S.cajas.length;
    // Nace donde está quien la llama (o justo debajo de su hueco, si es la primera) y se coloca en el suyo.
    const origen = alto ? { x: L.x, y: yCaja(k - 1) } : { x: L.x, y: yCaja(0) + L.paso };
    const pz = crearCaja(c, origen, true);
    pz.g.style.opacity = '0';
    S.cajas.push(c);
    if (alto) alto.fase = 'espera';
    if (!instanteAhora()) await motor.dormir(34);
    pz.g.classList.remove('m-sin');
    pz.g.style.opacity = '1';
    colocar(pz.g, L.x, yCaja(k));
    pintar();
    destello(pz.rect, 'm-rebote');
    if (c.base) { if (alto) narrar('r_llama_base', { p: num(alto.n) }); else narrar('r_base'); }
    else if (alto) narrar('r_llama', { p: num(alto.n), n: num(c.n) });
    else narrar('r_primera', { n: num(c.n) });
    await motor.dormir(380);
  }

  async function devolver(): Promise<void> {
    if (S.esperando) return;
    instante();
    if (S.desborda) { narrar('r_desbordada'); return; }
    const alto = cima();
    if (!alto) { narrar(S.terminada ? 'r_terminada' : 'r_vacia'); return; }
    if (alto.fase !== 'lista') {
      narrar('r_aun_no', { n: num(alto.n), m: num(alto.n - 1) });
      const pz = piezas.get(alto.id);
      if (pz) destello(pz.rect, 'm-agitar', 380);
      return;
    }
    if (reto && !motor.rapido) {
      const correcto = alto.v!;
      const cand = alto.base ? [0, 2, alto.n + 1] : [alto.n + alto.r!, alto.r!, alto.n * (alto.r! + 1), (alto.n + 1) * alto.r!, alto.n * alto.n];
      const valores = [correcto];
      for (const v of [...cand, correcto + 1, correcto * 2 + 1, correcto + 2]) { if (valores.length < 3 && !valores.includes(v)) valores.push(v); }
      // El orden no se sortea: sale del propio n, para que sea el mismo en cada visita.
      const giro = alto.n % 3;
      S.esperando = { id: alto.id, valores: valores.map((_, i) => valores[(i + giro) % 3]!), correcto };
      pintar();
      narrar(alto.base ? 'r_reto_base' : 'r_reto_pregunta', { n: num(alto.n), r: alto.r ?? 0 });
      return;
    }
    await devolverYa('');
  }

  async function devolverYa(previo: string): Promise<void> {
    instante();
    const alto = cima();
    if (!alto) return;
    const v = alto.v!;
    S.cajas.pop();
    S.rastro.push(v);
    const pz = piezas.get(alto.id);
    const debajo = cima();
    if (pz) {
      // Baja hacia quien la llamó y se apaga.
      colocar(pz.g, L.x, yCaja(S.cajas.length) + (debajo ? L.paso / 2 : 0));
      pz.g.style.opacity = '0';
      window.setTimeout(() => { pz.g.remove(); piezas.delete(alto.id); }, instanteAhora() ? 0 : 420);
      if (instanteAhora()) { pz.g.remove(); piezas.delete(alto.id); }
    }
    if (debajo) {
      debajo.fase = 'lista';
      debajo.r = v;
      debajo.v = debajo.n * v;
      narrar2(previo, 'r_devuelve', { n: num(alto.n), v, p: num(debajo.n), w: debajo.v });
    } else {
      S.resultado = v;
      S.terminada = true;
      narrar2(previo, 'r_fin', { n: num(alto.n), v });
    }
    pintar();
    await motor.dormir(420);
  }

  /** Una narración con un prefijo (el veredicto del reto) delante. */
  function narrar2(previo: string, clave: string, vars: Record<string, string | number>): void {
    mando?.narrar(`${previo}${R(clave, vars)}`);
  }

  async function tocaOpcion(re: Reto, v: number, g: SVGGElement): Promise<void> {
    if (S.esperando !== re) return;
    S.esperando = null;
    if (v === re.correcto) { await devolverYa(`${R('r_reto_ok')} `); return; }
    destello(g, 'm-agitar', 380);
    await motor.dormir(380);
    await devolverYa(`${R('r_reto_fallo', { v: re.correcto })} `);
  }

  async function tocaCaja(c: Caja): Promise<void> {
    if (S.esperando) return;
    if (c === cima()) { await devolver(); return; }
    instante();
    narrar('r_no_cima');
    const pz = piezas.get(c.id);
    if (pz) destello(pz.rect, 'm-agitar', 380);
  }

  /* ----------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    S = nuevo();
    marco.capa.replaceChildren();
    medidores.poner('profundidad', R('r_de', { k: 0, max: p.limite }), 0);
    medidores.poner('resultado', '—');
    if (marco.W()) dibujar();
  }

  /** El guion depende de la variante: con caso base baja y sube; sin él, baja hasta romper. */
  function lista(): PasoGuion[] {
    const pasos: PasoGuion[] = [{ accion: 'intro' }];
    if (conBase) {
      for (let i = 0; i <= nIni; i++) pasos.push({ accion: 'llamar' });
      for (let i = 0; i <= nIni; i++) pasos.push({ accion: 'devolver' });
    } else {
      for (let i = 0; i <= p.limite; i++) pasos.push({ accion: 'llamar' });
    }
    return pasos;
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: lista,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar(conBase ? 'r_intro_con' : 'r_intro_sin', { n: nIni }); },
      llamar: async () => llamar(),
      // En el guion, devolver nunca pide adivinar: el reto es del usuario.
      devolver: async () => { const r = reto; reto = false; await devolver(); reto = r; },
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'base', etiqueta: R('r_ctl_base'), valor: 'con', envolver: true,
      opciones: [{ id: 'con', etiqueta: R('r_base_con') }, { id: 'sin', etiqueta: R('r_base_sin') }],
      alCambiar(v) { conBase = v === 'con'; },
    },
    {
      tipo: 'deslizador', id: 'n', etiqueta: R('r_ctl_n'), min: 1, max: p.n.max, paso: 1, valor: nIni,
      alCambiar(v) {
        nIni = v;
        // Otro n es otra ejecución: el guion cambia de longitud y se empieza de nuevo.
        mando?.ir(0);
      },
    },
  ];

  mando = crearMando(contenedor, {
    total: () => lista().length,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 1900,
    acciones: [
      { id: 'llamar', etiqueta: R('r_btn_llamar'), icono: 'sumar', alPulsar: () => guion.tocar(llamar) },
      { id: 'devolver', etiqueta: R('r_btn_devolver'), icono: 'salir', alPulsar: () => guion.tocar(devolver) },
      {
        id: 'reto', etiqueta: R('r_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.esperando) { S.esperando = null; pintar(); }
          narrar(reto ? 'r_reto_on' : 'r_reto_off');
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

/**
 * Mecánica «dinamica-viva»: el árbol de llamadas de fib(n) y la memoria que lo poda.
 *
 * Tres maneras de calcular lo mismo sobre un único dibujo: el árbol COMPLETO de llamadas de la recursión
 * ingenua (lo que no se ejecuta queda como fantasma) y, debajo, una fila de casillas. La ingenua repite
 * trabajo —los nodos de borde discontinuo ya se habían calculado—; la memoizada consulta la fila y poda
 * el árbol (un punto viaja de la casilla al nodo que la lee); la ascendente no tiene árbol: rellena la
 * fila de izquierda a derecha sumando las dos casillas anteriores.
 *
 * Lo que enseña es la CUENTA: tres medidores guardan las llamadas de cada método y NO se borran al
 * cambiar de uno a otro, para poder compararlos. El reto pide señalar la casilla que se reutiliza.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { movimientoReducido, nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, crearGuion, crearMedidores, crearMotor, destello, escalar, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion, type Punto,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosDinamicaViva extends ParamsBase {
  rotulos: Record<string, string>;
  n: { inicial: number; min: number; max: number };
}

type Metodo = 'ingenua' | 'memo' | 'tabla';
type EstadoNodo = 'fantasma' | 'nuevo' | 'rep' | 'hit';
interface Nodo { id: number; n: number; hijos: number[]; u: number; nivel: number }
type Ev =
  | { t: 'llamada'; nodo: number; rep: boolean }
  | { t: 'hit'; nodo: number }
  | { t: 'guarda'; nodo: number }
  | { t: 'casilla'; k: number };
interface Pregunta { ev: Ev; correctas: number[]; marcadas: number[] }

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 322 };
const TACTIL_PX = 25.5;
const R_NODO = 11;

const fib = (n: number): number => { let a = 0; let b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; };

export function crearDinamicaViva(contenedor: HTMLElement, p: ParametrosDinamicaViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  let dicho = '';
  const decir = (txt: string): void => { dicho = txt; mando?.narrar(txt); };
  /** El veredicto del reto (acierto o fallo) va delante de lo primero que cuente la máquina después. */
  let veredicto = '';
  const narrar = (clave: string, vars?: Record<string, string | number>): void => {
    decir(veredicto ? `${veredicto} ${R(clave, vars)}` : R(clave, vars));
    veredicto = '';
  };

  let metodo: Metodo = 'ingenua';
  let N = p.n.inicial;
  let reto = false;

  /* ------------------------------------------------- el árbol y el plan de cada método -- */

  let arbol: Nodo[] = [];
  let hojas = 0;
  const construir = (): void => {
    arbol = [];
    hojas = 0;
    const baja = (n: number, nivel: number): number => {
      const id = arbol.length;
      const nd: Nodo = { id, n, hijos: [], u: 0, nivel };
      arbol.push(nd);
      if (n >= 2) {
        nd.hijos = [baja(n - 1, nivel + 1), baja(n - 2, nivel + 1)];
        nd.u = (arbol[nd.hijos[0]!]!.u + arbol[nd.hijos[1]!]!.u) / 2;
      } else nd.u = hojas++;
      return id;
    };
    baja(N, 0);
  };

  function plan(m: Metodo): Ev[] {
    const out: Ev[] = [];
    if (m === 'tabla') { for (let k = 2; k <= N; k++) out.push({ t: 'casilla', k }); return out; }
    const vistos = new Set<number>();
    const memo = new Set<number>();
    const visita = (id: number): void => {
      const nd = arbol[id]!;
      if (m === 'memo' && nd.n >= 2 && memo.has(nd.n)) { out.push({ t: 'hit', nodo: id }); return; }
      out.push({ t: 'llamada', nodo: id, rep: m === 'ingenua' && vistos.has(nd.n) });
      vistos.add(nd.n);
      nd.hijos.forEach(visita);
      if (m === 'memo' && nd.n >= 2) { out.push({ t: 'guarda', nodo: id }); memo.add(nd.n); }
    };
    visita(0);
    return out;
  }
  /** Lo que cuenta cada método: llamadas (ingenua y memoizada) o sumas (ascendente). */
  const cuenta = (m: Metodo): number => plan(m).filter((e) => e.t !== 'guarda').length;

  let planes: Record<Metodo, Ev[]>;
  const calcular = (): void => { construir(); planes = { ingenua: plan('ingenua'), memo: plan('memo'), tabla: plan('tabla') }; };
  calcular();

  /* ----------------------------------------------------------------------- estado -- */

  const nuevo = () => ({
    k: 0,
    estado: arbol.map((): EstadoNodo => 'fantasma'),
    activo: -1,
    memoria: Array<number | null>(N + 1).fill(null),
    llamadas: 0,
    sumas: 0,
    resalta: new Set<number>(),
    pregunta: null as Pregunta | null,
  });
  let S = nuevo();
  const alIniciar = (): void => { if (metodo === 'tabla') { S.memoria[0] = 0; S.memoria[1] = 1; } };
  alIniciar();
  /** Cuentas finales de cada método. Sobreviven al cambio de método; las borra cambiar n. */
  const marcador: Partial<Record<Metodo, number>> = {};

  /* ------------------------------------------------------------ marco y geometría -- */

  let svg: SVGSVGElement;
  let e: ReturnType<typeof escalar>;
  let L: ReturnType<typeof layout>;
  let gAnim: SVGGElement;
  let gFila: SVGGElement;
  let nodos: Array<{ c: SVGCircleElement; t: SVGTextElement; pos: Punto }> = [];
  let aristas: Array<{ l: SVGLineElement; hijo: number }> = [];
  let celdas: Array<{ g: SVGGElement; r: SVGRectElement; t: SVGTextElement }> = [];
  let txtLeyenda: SVGTextElement;

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'ingenua', etiqueta: R('d_m_ingenua'), barra: true },
    { id: 'memo', etiqueta: R('d_m_memo'), barra: true },
    { id: 'tabla', etiqueta: R('d_m_tabla'), barra: true },
  ]);

  function layout(estrecho: boolean, escala: number) {
    const h = Math.max(estrecho ? 34 : 30, Math.ceil(TACTIL_PX / escala));
    if (!estrecho) {
      return { estrecho, h, ancho: ANCHA.ancho, hoja: Math.min(70, 640 / Math.max(1, hojas)), y0: 22, nivel: Math.min(40, 154 / Math.max(1, N - 1)), cw: 54, paso: 62, yFila: 214, yCap: 198, yEt: 258, yLey: 284 };
    }
    return { estrecho, h, ancho: ESTRECHA.ancho, hoja: Math.min(44, 330 / Math.max(1, hojas)), y0: 22, nivel: Math.min(34, 140 / Math.max(1, N - 1)), cw: 40, paso: 46, yFila: 214, yCap: 198, yEt: 268, yLey: 298 };
  }
  const instanteAhora = (): boolean => motor.rapido || movimientoReducido();
  const instante = (): void => { svg.classList.toggle('m-instante', instanteAhora()); };

  const xCelda = (k: number): number => (L.ancho - (N + 1) * L.paso + (L.paso - L.cw)) / 2 + k * L.paso;
  const centroCelda = (k: number): Punto => ({ x: xCelda(k) + L.cw / 2, y: L.yFila + L.h / 2 });

  function dibujar(): void {
    e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    L = layout(e.estrecho, e.s);
    const x0 = (L.ancho - hojas * L.hoja) / 2;
    const g = e.g;
    nodos = [];
    aristas = [];
    const gArbol = nodo('g');
    g.append(gArbol);
    arbol.forEach((nd) => {
      const pos = { x: x0 + (nd.u + 0.5) * L.hoja, y: L.y0 + nd.nivel * L.nivel };
      nodos.push({ c: nodo('circle', { cx: pos.x, cy: pos.y, r: R_NODO, class: 'm-forma' }), t: nodo('text', {}), pos });
    });
    for (const nd of arbol) for (const h of nd.hijos) {
      const a = nodos[nd.id]!.pos;
      const b = nodos[h]!.pos;
      const l = nodo('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'm-linea m-fino' });
      gArbol.append(l);
      aristas.push({ l, hijo: h });
    }
    arbol.forEach((nd) => {
      const q = nodos[nd.id]!;
      gArbol.append(q.c);
      q.t = texto(gArbol, q.pos.x, q.pos.y + 1, String(nd.n), 'm-txt m-neg m-mono');
    });
    gFila = nodo('g');
    g.append(gFila);
    gAnim = nodo('g', { 'pointer-events': 'none' });
    g.append(gAnim);
    txtLeyenda = texto(g, L.ancho / 2, L.yLey, '', 'm-txt m-sec');
    // La fila de casillas (la ingenua no tiene memoria: ahí va un aviso).
    celdas = [];
    if (metodo === 'ingenua') {
      texto(gFila, L.ancho / 2, L.yFila + L.h / 2, R('d_sin_memoria'), 'm-txt m-sec');
    } else {
      texto(gFila, xCelda(0), L.yCap, R(metodo === 'memo' ? 'd_cap_memoria' : 'd_cap_tabla'), 'm-txt m-tit', 'start');
      for (let k = 0; k <= N; k++) {
        const x = xCelda(k);
        const cg = nodo('g');
        const r = nodo('rect', { x, y: L.yFila, width: L.cw, height: L.h, rx: 8, class: 'm-forma' });
        cg.append(r, nodo('rect', { x, y: L.yFila, width: L.cw, height: L.h, fill: 'transparent' }), nodo('rect', { x: x - 3, y: L.yFila - 3, width: L.cw + 6, height: L.h + 6, rx: 11, class: 'm-foco' }));
        const t = texto(cg, x + L.cw / 2, L.yFila + L.h / 2 + 1, '', 'm-txt m-neg m-mono');
        texto(gFila, x + L.cw / 2, L.yEt, R('d_f', { k }), 'm-txt m-sec');
        tocable(cg, R('d_aria_casilla', { k }), () => guion.tocar(() => tocaCasilla(k)));
        gFila.append(cg);
        celdas.push({ g: cg, r, t });
      }
    }
    pintar();
  }

  /** Estado → dibujo. */
  function pintar(): void {
    S.estado.forEach((st, i) => {
      const q = nodos[i];
      if (!q) return;
      const act = S.activo === i;
      q.c.setAttribute('class', `m-forma ${st === 'fantasma' ? 'm-hueco m-fino' : st === 'rep' ? 'm-tinte m-senal m-disc' : st === 'hit' ? 'm-tinte m-ac m-disc' : 'm-tinte m-ac'}${act ? ' m-actual' : ''}`);
      q.t.setAttribute('class', `m-txt m-neg m-mono${st === 'fantasma' ? ' m-sec' : ''}`);
    });
    aristas.forEach(({ l, hijo }) => l.setAttribute('class', `m-linea${S.estado[hijo] === 'fantasma' ? ' m-fino' : ''}`));
    celdas.forEach((c, k) => {
      const v = S.memoria[k];
      c.r.setAttribute('class', `m-forma ${v === null ? 'm-hueco m-fino m-disc' : 'm-tinte m-ac'}${S.resalta.has(k) ? ' m-senal' : ''}`);
      c.t.textContent = v === null ? '' : String(v);
      c.g.classList.toggle('m-reto', S.pregunta !== null);
    });
    txtLeyenda.textContent = R(metodo === 'ingenua' ? 'd_ley_ingenua' : metodo === 'memo' ? 'd_ley_memo' : 'd_ley_tabla');
    medir();
  }

  function medir(): void {
    const total = cuenta('ingenua');
    (['ingenua', 'memo', 'tabla'] as Metodo[]).forEach((m) => {
      const fin = cuenta(m);
      const final = (v: number): string => (m === 'tabla' ? R('d_tabla_val', { k: 0, s: v }) : R('d_llamadas', { k: v }));
      let v = 0;
      let txt = '—';
      const hecho = m === 'tabla' ? S.sumas : S.llamadas;
      if (m === metodo && hecho < fin) { v = hecho; txt = R(m === 'tabla' ? 'd_curso_tabla' : 'd_curso', { k: hecho, total: fin }); }
      else if (marcador[m] !== undefined) { v = marcador[m]!; txt = final(v); }
      medidores.poner(m, txt, v / total);
    });
  }

  /* ----------------------------------------------------------------- los gestos -- */

  function punto(clase = 'm-punto'): SVGGElement {
    const gp = nodo('g');
    gp.append(nodo('circle', { r: 6, class: clase }));
    gAnim.append(gp);
    return gp;
  }
  const escalaPx = (): number => (marco.W() || 1) / (e.estrecho ? ESTRECHA.ancho : ANCHA.ancho);
  async function viaja(pts: Punto[], clase = 'm-punto'): Promise<void> {
    const d = punto(clase);
    try { await motor.viajar(d, pts, 0.5 / escalaPx()); } finally { d.remove(); }
  }
  const sobreNodo = (id: number): Punto => ({ x: nodos[id]!.pos.x, y: nodos[id]!.pos.y + R_NODO });

  /** Ejecuta un acontecimiento del plan: el mismo para el guion y para el botón «Siguiente». */
  async function ejecutar(ev: Ev): Promise<void> {
    instante();
    S.resalta.clear();
    S.pregunta = null;
    if (ev.t === 'llamada') {
      const nd = arbol[ev.nodo]!;
      S.llamadas++;
      S.activo = ev.nodo;
      S.estado[ev.nodo] = ev.rep ? 'rep' : 'nuevo';
      pintar();
      onda(ev.nodo);
      const a = nd.n - 1;
      const b = nd.n - 2;
      if (nd.n < 2) narrar('c_base', { n: nd.n });
      else if (ev.rep) narrar('c_rep', { n: nd.n, a, b });
      else narrar(metodo === 'memo' ? 'c_nueva_memo' : 'c_nueva', { n: nd.n, a, b });
      await motor.dormir(320);
      S.activo = -1;
    } else if (ev.t === 'hit') {
      const nd = arbol[ev.nodo]!;
      S.llamadas++;
      S.activo = ev.nodo;
      S.estado[ev.nodo] = 'hit';
      S.resalta.add(nd.n);
      pintar();
      narrar('c_hit', { n: nd.n, v: fib(nd.n) });
      destello(celdas[nd.n]!.r, 'm-rebote');
      await viaja([sobreCelda(nd.n), sobreNodo(ev.nodo)]);
      S.activo = -1;
      await motor.dormir(160);
    } else if (ev.t === 'guarda') {
      const nd = arbol[ev.nodo]!;
      S.activo = ev.nodo;
      pintar();
      await viaja([sobreNodo(ev.nodo), sobreCelda(nd.n)]);
      S.memoria[nd.n] = fib(nd.n);
      S.activo = -1;
      pintar();
      destello(celdas[nd.n]!.r, 'm-rebote');
      narrar('c_guarda', { n: nd.n, a: fib(nd.n - 1), b: fib(nd.n - 2), v: fib(nd.n) });
      await motor.dormir(240);
    } else {
      const k = ev.k;
      S.resalta.add(k - 1);
      S.resalta.add(k - 2);
      pintar();
      await Promise.all([viaja([sobreCelda(k - 1), sobreCelda(k)]), viaja([sobreCelda(k - 2), sobreCelda(k)])]);
      S.sumas++;
      S.memoria[k] = fib(k);
      S.resalta.clear();
      pintar();
      destello(celdas[k]!.r, 'm-rebote');
      narrar('t_calcula', { k, a: k - 1, b: k - 2, va: fib(k - 1), vb: fib(k - 2), v: fib(k) });
      await motor.dormir(240);
    }
    S.k++;
    const fin = S.k >= planes[metodo].length;
    if (fin) {
      marcador[metodo] = metodo === 'tabla' ? S.sumas : S.llamadas;
      pintar();
      decir(`${dicho} ${R(metodo === 'ingenua' ? 'd_fin_ingenua' : metodo === 'memo' ? 'd_fin_memo' : 'd_fin_tabla', { k: S.llamadas, s: S.sumas, n: N, t: cuenta('ingenua') })}`);
    }
  }
  const sobreCelda = (k: number): Punto => ({ x: centroCelda(k).x, y: L.yFila });

  function onda(id: number): void {
    const q = nodos[id]!;
    const c = nodo('circle', { cx: q.pos.x, cy: q.pos.y, r: R_NODO, class: 'm-onda' });
    gAnim.append(c);
    void motor.tween(520, (t) => { c.setAttribute('r', String(R_NODO + t * 14)); c.setAttribute('opacity', String(1 - t)); }).catch(() => undefined).finally(() => c.remove());
  }

  /* --------------------------------------------------------- el botón y el reto -- */

  async function siguiente(): Promise<void> {
    if (S.pregunta) return;
    instante();
    const ev = planes[metodo][S.k];
    if (!ev) { narrar('d_ya_esta'); return; }
    if (reto && !motor.rapido && metodo !== 'ingenua' && (ev.t === 'hit' || ev.t === 'casilla')) {
      const correctas = ev.t === 'hit' ? [arbol[ev.nodo]!.n] : [ev.k - 1, ev.k - 2];
      S.pregunta = { ev, correctas, marcadas: [] };
      pintar();
      narrar(ev.t === 'hit' ? 'd_reto_hit' : 'd_reto_suma', ev.t === 'hit' ? { n: arbol[ev.nodo]!.n } : { k: ev.k });
      return;
    }
    await ejecutar(ev);
  }

  async function tocaCasilla(k: number): Promise<void> {
    const q = S.pregunta;
    const c = celdas[k];
    if (!c) return;
    if (q) {
      if (!q.correctas.includes(k) || q.marcadas.includes(k)) {
        destello(c.r, 'm-agitar', 380);
        await motor.dormir(380);
        S.pregunta = null;
        q.correctas.forEach((x) => S.resalta.add(x));
        pintar();
        veredicto = `${R('d_reto_fallo')} ${R(q.ev.t === 'hit' ? 'd_reto_fallo_hit' : 'd_reto_fallo_suma', { a: q.correctas[0]!, b: q.correctas[1] ?? 0 })}`;
        await motor.dormir(500);
        await ejecutarSin(q.ev);
        return;
      }
      q.marcadas.push(k);
      S.resalta.add(k);
      pintar();
      if (q.marcadas.length < q.correctas.length) { narrar('d_reto_una'); return; }
      S.pregunta = null;
      veredicto = R('d_reto_ok');
      await motor.dormir(200);
      await ejecutarSin(q.ev);
      return;
    }
    // Sin reto: tocar una casilla pregunta de dónde sale su valor.
    instante();
    const v = S.memoria[k] ?? null;
    S.resalta.clear();
    if (v === null) { pintar(); narrar('d_casilla_vacia', { k }); return; }
    if (k < 2) { S.resalta.add(k); pintar(); narrar('d_casilla_base', { k, v }); return; }
    S.resalta.add(k - 1);
    S.resalta.add(k - 2);
    pintar();
    destello(c.r, 'm-rebote');
    narrar('d_casilla_origen', { k, v, a: k - 1, b: k - 2, va: fib(k - 1), vb: fib(k - 2) });
  }

  /** Ejecuta el acontecimiento ya acertado o fallado sin volver a preguntar. */
  async function ejecutarSin(ev: Ev): Promise<void> {
    const r = reto;
    reto = false;
    try { await ejecutar(ev); } finally { reto = r; }
  }

  /* -------------------------------------------------- reinicio, guion y mando -- */

  function reiniciar(): void {
    S = nuevo();
    alIniciar();
    marco.capa.replaceChildren();
    if (marco.W()) dibujar();
  }

  const lista = (): PasoGuion[] => [{ accion: 'intro' }, ...planes[metodo].map((): PasoGuion => ({ accion: 'paso' }))];

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: lista,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar(metodo === 'ingenua' ? 'd_intro_ingenua' : metodo === 'memo' ? 'd_intro_memo' : 'd_intro_tabla', { n: N }); },
      // En el guion, nunca se pide adivinar: el reto es del usuario.
      paso: async () => { const ev = planes[metodo][S.k]; if (ev) await ejecutarSin(ev); },
    },
  });

  const ajustarBotones = (): void => {
    const r = mando?.boton('reto');
    if (r) r.hidden = metodo === 'ingenua';
  };

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'metodo', etiqueta: R('d_ctl_metodo'), valor: metodo, envolver: true,
      opciones: [
        { id: 'ingenua', etiqueta: R('d_op_ingenua') },
        { id: 'memo', etiqueta: R('d_op_memo') },
        { id: 'tabla', etiqueta: R('d_op_tabla') },
      ],
      alCambiar(v) { metodo = v as Metodo; ajustarBotones(); },
    },
    {
      tipo: 'deslizador', id: 'n', etiqueta: R('d_ctl_n'), min: p.n.min, max: p.n.max, paso: 1, valor: N,
      alCambiar(v) {
        N = v;
        calcular();
        for (const m of ['ingenua', 'memo', 'tabla'] as Metodo[]) delete marcador[m];
        // Otro n es otro árbol y otro guion: se empieza de nuevo.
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
    intervalo: 1500,
    acciones: [
      { id: 'siguiente', etiqueta: R('d_btn_siguiente'), icono: 'paso', alPulsar: () => guion.tocar(siguiente) },
      {
        id: 'reto', etiqueta: R('d_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(() => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          if (!reto && S.pregunta) { S.pregunta = null; pintar(); }
          narrar(reto ? 'd_reto_on' : 'd_reto_off');
        }),
      },
    ],
  });
  mando.boton('reto')?.setAttribute('aria-pressed', 'false');
  ajustarBotones();

  cerrarPieza(contenedor, p);
  // `calcular` y los controles se montan antes que el lienzo: lo dibuja el marco al medirse.
  if (marco.W()) dibujar();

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

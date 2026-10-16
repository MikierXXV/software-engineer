/**
 * Mecánica «busqueda-viva»: una carrera entre la búsqueda binaria y la lineal sobre la MISMA fila.
 *
 * Cada «Siguiente paso» es una ronda: una comparación de cada una. Así se ve lo que importa: la binaria
 * descarta la mitad de lo que queda y acaba en cuatro comparaciones o menos, mientras la lineal sigue
 * contando una a una. Con la fila «Desordenada» la binaria descarta una mitad que contenía el dato y se
 * equivoca; la casilla donde estaba se marca con trazo discontinuo.
 *
 * Se toca: el deslizador del objetivo (reacciona al instante), «Siguiente paso» y el modo reto: antes de
 * cada comparación de la binaria hay que decir hacia dónde sigue (izquierda, aquí o derecha) con tres
 * botones grandes. Las casillas no son tocables: en móvil quince caben, pero no a 24 px.
 *
 * Los marcadores izq / medio / der son persistentes: su posición se declara y el CSS la anima.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, colocar, crearGuion, crearMedidores, crearMotor, destello, escalar, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosBusquedaViva extends ParamsBase {
  rotulos: Record<string, string>;
  ordenada: number[];
  desordenada: number[];
  /** Rango del deslizador del objetivo. */
  objetivo: { min: number; max: number; inicial: number };
  guion: PasoGuion[];
}

type Respuesta = 'izq' | 'aqui' | 'der';

const ANCHA: CajaDiseno = { ancho: 700, alto: 284 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 276 };

export function crearBusquedaViva(contenedor: HTMLElement, p: ParametrosBusquedaViva): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let ordenada = true;
  let objetivo = p.objetivo.inicial;
  let reto = false;
  let ritmo = 1;
  const datos = (): number[] => (ordenada ? p.ordenada : p.desordenada);
  const N = p.ordenada.length;

  const nuevoEstado = () => ({
    izq: 0, der: N - 1, mid: -1,
    descartada: Array<boolean>(N).fill(false),
    cb: 0, hechaB: false, hallB: -1,
    cl: 0, hechaL: false, hallL: -1, cursor: -1,
    cand: [N] as number[],
    espera: null as { mid: number; correcta: Respuesta } | null,
    previo: '',
    fallo: -1,
  });
  let S = nuevoEstado();

  /* ------------------------------------------------------------ marco y geometría -- */

  let capa: SVGGElement;
  let L: ReturnType<typeof layout>;
  let celdasB: SVGRectElement[] = [];
  let celdasL: SVGRectElement[] = [];
  let txtB: SVGTextElement[] = [];
  let txtL: SVGTextElement[] = [];
  let mIzq: SVGGElement;
  let mMed: SVGGElement;
  let mDer: SVGGElement;
  let tIzq: SVGTextElement;
  let tMed: SVGTextElement;
  let tDer: SVGTextElement;
  let titB: SVGTextElement;
  let titL: SVGTextElement;
  let rastro: SVGTextElement;
  let gBotones: SVGGElement;

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const svg = marco.svg;
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'bin', etiqueta: R('bs_m_bin'), barra: true },
    { id: 'lin', etiqueta: R('bs_m_lin'), barra: true },
    { id: 'cand', etiqueta: R('bs_m_cand'), barra: true },
  ]);

  function layout(estrecho: boolean) {
    if (!estrecho) {
      const step = 44;
      const w = 40;
      return { estrecho, step, w, h: 40, x0: (700 - (N * step - (step - w))) / 2, yB: 56, yL: 168, titB: 20, titL: 146, yMed: 44, yIzq: 108, yDer: 125, yRastro: 222, bot: { y: 236, w: 120, h: 38, gap: 12 } };
    }
    const step = 22.5;
    const w = 20.5;
    return { estrecho, step, w, h: 32, x0: (360 - (N * step - (step - w))) / 2, yB: 52, yL: 170, titB: 16, titL: 142, yMed: 38, yIzq: 96, yDer: 113, yRastro: 218, bot: { y: 230, w: 108, h: 40, gap: 6 } };
  }
  const xC = (i: number): number => L.x0 + i * L.step;

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    L = layout(e.estrecho);
    capa = e.g;
    const v = datos();
    const fila = (y: number): { rs: SVGRectElement[]; ts: SVGTextElement[] } => {
      const rs: SVGRectElement[] = [];
      const ts: SVGTextElement[] = [];
      v.forEach((val, i) => {
        const r = nodo('rect', { x: xC(i), y, width: L.w, height: L.h, rx: 5, class: 'm-forma' });
        capa.append(r);
        rs.push(r);
        ts.push(texto(capa, xC(i) + L.w / 2, y + L.h / 2 + 1, String(val), 'm-txt m-neg m-mono'));
      });
      return { rs, ts };
    };
    titB = texto(capa, L.x0, L.titB, '', 'm-txt m-tit', 'start');
    const b = fila(L.yB);
    celdasB = b.rs; txtB = b.ts;
    titL = texto(capa, L.x0, L.titL, '', 'm-txt m-tit', 'start');
    const l = fila(L.yL);
    celdasL = l.rs; txtL = l.ts;
    const marcador = (clase: string): { g: SVGGElement; t: SVGTextElement } => {
      const g = nodo('g', { class: 'm-it' });
      const t = texto(g, 0, 0, '', clase, 'middle');
      capa.append(g);
      return { g, t };
    };
    const a = marcador('m-txt m-ac'); mIzq = a.g; tIzq = a.t;
    const m = marcador('m-txt m-neg'); mMed = m.g; tMed = m.t;
    const d = marcador('m-txt m-ac'); mDer = d.g; tDer = d.t;
    rastro = texto(capa, L.x0, L.yRastro, '', 'm-txt m-sec', 'start');
    gBotones = nodo('g');
    capa.append(gBotones);
    pintar(true);
  }

  const instante = (): void => { svg.classList.toggle('m-instante', motor.rapido); };
  const esp = (ms: number): Promise<void> => motor.dormir(ms * ritmo);

  /* --------------------------------------------------------------- estado → dibujo -- */

  function pintar(recien = false): void {
    const v = datos();
    const buscando = !S.hechaB;
    celdasB.forEach((r, i) => {
      let c = 'm-forma';
      if (S.hallB === i) c = 'm-forma m-visto';
      else if (S.fallo === i) c = 'm-forma m-senal m-disc';
      else if (S.espera && i === S.espera.mid) c = 'm-forma m-actual m-tinte';
      else if (S.mid === i && buscando) c = 'm-forma m-actual m-tinte';
      else if (S.descartada[i]) c = 'm-forma m-hueco m-fino';
      else if (!S.hechaB && i >= S.izq && i <= S.der) c = 'm-forma m-tinte m-ac';
      r.setAttribute('class', c);
      txtB[i]?.setAttribute('class', `m-txt m-neg m-mono${S.hallB === i ? ' m-sobre' : ''}`);
    });
    celdasL.forEach((r, i) => {
      let c = 'm-forma';
      if (S.hallL === i) c = 'm-forma m-visto';
      else if (S.cursor === i && !S.hechaL) c = 'm-forma m-actual m-tinte';
      else if (i < S.cl) c = 'm-forma m-tinte';
      r.setAttribute('class', c);
      txtL[i]?.setAttribute('class', `m-txt m-neg m-mono${S.hallL === i ? ' m-sobre' : ''}`);
    });
    const c = L.estrecho ? '_c' : '';
    titB.textContent = R(`bs_fila_bin${c}`, { n: S.cb });
    titL.textContent = R(`bs_fila_lin${c}`, { n: S.cl });

    // Los marcadores: medio arriba; izq y der debajo (der baja un renglón si están pegados).
    const vivo = !S.hechaB && S.izq <= S.der;
    for (const [g, t] of [[mIzq, tIzq], [mMed, tMed], [mDer, tDer]] as const) {
      g.style.opacity = vivo ? '1' : '0';
      if (recien) g.classList.add('m-sin');
      void t;
    }
    const mid = S.espera ? S.espera.mid : S.mid >= 0 ? S.mid : (S.izq + S.der) >> 1;
    const igual = S.izq === S.der;
    tIzq.textContent = vivo ? R(igual ? 'bs_marca_izq_der' : 'bs_marca_izq') : '';
    tMed.textContent = vivo ? R('bs_marca_medio') : '';
    tDer.textContent = vivo && !igual ? R('bs_marca_der') : '';
    colocar(mIzq, xC(S.izq) + L.w / 2, L.yIzq);
    colocar(mMed, xC(mid) + L.w / 2, L.yMed);
    colocar(mDer, xC(S.der) + L.w / 2, S.der - S.izq <= 1 ? L.yDer : L.yIzq);
    mDer.style.opacity = vivo && !igual ? '1' : '0';
    if (recien) requestAnimationFrame(() => [mIzq, mMed, mDer].forEach((g) => g.classList.remove('m-sin')));

    rastro.textContent = `${R('bs_rastro')} ${S.cand.join(' → ')}`;
    pintarBotones();
    const total = v.length;
    medidores.poner('bin', String(S.cb), S.cb / total, S.hechaB && S.hallB < 0 && S.fallo >= 0);
    medidores.poner('lin', String(S.cl), S.cl / total);
    medidores.poner('cand', String(S.hechaB ? (S.hallB >= 0 ? 1 : 0) : S.der - S.izq + 1), (S.hechaB ? (S.hallB >= 0 ? 1 : 0) : S.der - S.izq + 1) / total);
  }

  /** Los tres botones del reto, grandes: valen en móvil donde las casillas no llegan a 24 px. */
  function pintarBotones(): void {
    gBotones.replaceChildren();
    if (!S.espera) return;
    const b = L.bot;
    const x0 = (L.estrecho ? 360 : 700) / 2 - (3 * b.w + 2 * b.gap) / 2;
    (['izq', 'aqui', 'der'] as const).forEach((r, k) => {
      const g = nodo('g', { 'data-r': r });
      const x = x0 + k * (b.w + b.gap);
      g.append(nodo('rect', { x, y: b.y, width: b.w, height: b.h, rx: 10, class: 'm-forma m-tinte m-ac m-enfasis' }));
      g.append(nodo('rect', { x: x - 3, y: b.y - 3, width: b.w + 6, height: b.h + 6, rx: 13, class: 'm-foco' }));
      texto(g, x + b.w / 2, b.y + b.h / 2 + 1, R(`bs_op_${r}`), 'm-txt m-neg');
      tocable(g, R(`bs_aria_${r}`), () => guion.tocar(() => responder(r)));
      gBotones.append(g);
    });
  }

  /* ------------------------------------------------------------------- la carrera -- */

  const pasosRestantes = (cand: number): number => Math.floor(Math.log2(cand)) + 1;

  /** Una comparación de la binaria. Devuelve su frase. */
  function pasoBinario(): string {
    const v = datos();
    const mid = (S.izq + S.der) >> 1;
    S.mid = mid;
    S.cb++;
    const x = objetivo;
    if (v[mid] === x) {
      S.hechaB = true; S.hallB = mid;
      S.cand.push(1);
      return R('bs_bin_hallado', { mid: mid + 1, x, n: S.cb });
    }
    const menor = v[mid]! < x;
    if (menor) { for (let i = S.izq; i <= mid; i++) S.descartada[i] = true; S.izq = mid + 1; }
    else { for (let i = mid; i <= S.der; i++) S.descartada[i] = true; S.der = mid - 1; }
    const quedan = Math.max(0, S.der - S.izq + 1);
    S.cand.push(quedan);
    let f = R(menor ? 'bs_bin_menor' : 'bs_bin_mayor', { mid: mid + 1, v: v[mid]!, x });
    if (quedan === 0) {
      S.hechaB = true;
      const donde = v.indexOf(x);
      f += ` ${R('bs_bin_ausente', { x, n: S.cb })}`;
      if (donde >= 0) { S.fallo = donde; f += ` ${R('bs_bin_falla', { pos: donde + 1 })}`; }
    } else f += ` ${R('bs_quedan', { k: quedan, p: pasosRestantes(quedan) })}`;
    return f;
  }

  function pasoLineal(): string {
    const v = datos();
    S.cursor = S.cl;
    S.cl++;
    if (v[S.cursor] === objetivo) {
      S.hechaL = true; S.hallL = S.cursor;
      return R('bs_lin_hallado', { i: S.cursor + 1, n: S.cl });
    }
    if (S.cl >= v.length) { S.hechaL = true; return R('bs_lin_ausente', { n: S.cl }); }
    return R('bs_lin_mira', { i: S.cursor + 1, v: v[S.cursor]! });
  }

  async function ronda(previo = ''): Promise<void> {
    instante();
    const fb = !S.hechaB ? pasoBinario() : '';
    const fl = !S.hechaL ? pasoLineal() : '';
    const fin = S.hechaB && S.hechaL;
    const resumen = fin ? ` ${R('bs_fin', { b: S.cb, l: S.cl })}` : '';
    mando?.narrar(`${previo}${previo ? ' ' : ''}${[fb, fl].filter(Boolean).join(' ')}${resumen}`);
    pintar();
    await esp(750);
  }

  async function avanzar(): Promise<void> {
    instante();
    if (S.espera) return;
    if (S.hechaB && S.hechaL) { narrar('bs_ya'); return; }
    if (reto && !motor.rapido && !S.hechaB) {
      const v = datos();
      const mid = (S.izq + S.der) >> 1;
      const correcta: Respuesta = v[mid] === objetivo ? 'aqui' : v[mid]! < objetivo ? 'der' : 'izq';
      S.espera = { mid, correcta };
      pintar();
      narrar('bs_reto_pregunta', { mid: mid + 1, v: v[mid]!, x: objetivo });
      return;
    }
    await ronda();
  }

  async function responder(r: Respuesta): Promise<void> {
    const e = S.espera;
    if (!e) return;
    instante();
    S.espera = null;
    const ok = r === e.correcta;
    const v = datos();
    const previo = R(ok ? 'bs_reto_ok' : 'bs_reto_fallo', { mid: e.mid + 1, v: v[e.mid]!, x: objetivo, d: R(`bs_dir_${e.correcta}`) });
    if (!ok) {
      const c = celdasB[e.mid];
      if (c) destello(c, 'm-agitar', 380);
      await motor.dormir(380);
    }
    await ronda(previo);
  }

  async function hastaElFinal(): Promise<void> {
    instante();
    const antes = ritmo;
    ritmo = 0.3;
    try { while (!(S.hechaB && S.hechaL)) await ronda(); } finally { ritmo = antes; }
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
        const esta = datos().includes(objetivo);
        narrar(esta ? 'bs_intro' : 'bs_intro_ausente', { x: objetivo, n: N });
      },
      avanzar: async () => { const r = reto; reto = false; try { await avanzar(); } finally { reto = r; } },
      terminar: hastaElFinal,
    },
  });

  const controles: Control[] = [
    {
      tipo: 'deslizador', id: 'objetivo', etiqueta: R('bs_ctl_objetivo'), min: p.objetivo.min, max: p.objetivo.max, valor: objetivo,
      alCambiar(v) { objetivo = v; mando?.ir(0); },
    },
    {
      tipo: 'opciones', id: 'fila', etiqueta: R('bs_ctl_fila'), valor: 'ordenada', envolver: true,
      opciones: [{ id: 'ordenada', etiqueta: R('bs_fila_ordenada') }, { id: 'desordenada', etiqueta: R('bs_fila_desordenada') }],
      alCambiar(v) { ordenada = v === 'ordenada'; },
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
      { id: 'avanzar', etiqueta: R('bs_btn_avanzar'), icono: 'paso', alPulsar: () => guion.tocar(avanzar) },
      {
        id: 'reto', etiqueta: R('bs_btn_reto'), icono: 'reto',
        alPulsar: () => guion.tocar(async () => {
          reto = !reto;
          mando?.boton('reto')?.setAttribute('aria-pressed', String(reto));
          narrar(reto ? 'bs_reto_on' : 'bs_reto_off');
          // Si se apaga a mitad de una pregunta, la ronda sigue sola.
          if (!reto && S.espera) { S.espera = null; await ronda(); }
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

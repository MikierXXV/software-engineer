/**
 * Mecánica «cortacircuitos-vivo»: un servicio que depende de otro que se cae.
 *
 * El cliente llama a A y A llama a B. Seis hilos de A son lo que se agota: cada llamada a un B caído
 * ocupa uno y no lo suelta (barra que se vacía si hay timeout). Sin protección los hilos se llenan y A
 * deja de atender a todos; con timeout se liberan, pero cada petición espera y falla; con cortacircuitos
 * (cerrado → abierto → semiabierto) A falla al instante y B respira. El tiempo es lo que se ve pasar:
 * la barra de cada hilo y la cuenta atrás del cortacircuitos.
 *
 * El reloj solo corre cuando el usuario manda (o hay tráfico): durante el guion el tiempo avanza con
 * la acción «esperar», para que Reproducir y el salto a un paso den siempre el mismo estado.
 * Lo común (guion = acciones, «Tu turno», medidores, viajes) vive en `motor.ts`.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, crearGuion, crearMedidores, crearMotor, destello, escalar, rotularBoton, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion, type Punto,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

type Proteccion = 'ninguna' | 'timeout' | 'corte';
type Disyuntor = 'cerrado' | 'abierto' | 'semi';

export interface ParametrosCortacircuitosVivo extends ParamsBase {
  rotulos: Record<string, string>;
  /** Hilos de A: lo que se agota. */
  hilos: number;
  timeout_ms: number;
  /** Fallos seguidos que abren el cortacircuitos. */
  fallos_max: number;
  /** Cuánto se queda abierto antes de probar, en ms. */
  abierto_ms: number;
  /** Peticiones por segundo del tráfico automático al arrancar. */
  ritmo: number;
  /** Cuántos puntos vivos puede haber a la vez. */
  max_puntos: number;
  guiones: Record<Proteccion, PasoGuion[]>;
}

interface Llamada { edad: number; parada: boolean; dot: SVGGElement | null }
interface Casilla { r: SVGRectElement; bar: SVGRectElement; t: SVGTextElement }

const ANCHA: CajaDiseno = { ancho: 700, alto: 240 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };

export function crearCortacircuitosVivo(contenedor: HTMLElement, p: ParametrosCortacircuitosVivo): Visualizacion {
  const H = p.hilos;
  const TIMEOUT = p.timeout_ms;
  const ABIERTO = p.abierto_ms;
  const rotulo = lector(p.rotulos);
  const seg = (ms: number): number => Math.round(ms / 100) / 10;
  /** `{t}` plazo del timeout, `{w}` espera del cortacircuitos, `{fm}` fallos que lo abren, `{max}` hilos: valen en cualquier rótulo. */
  const R = (clave: string, vars: Record<string, string | number> = {}): string => rotulo(clave, { t: seg(TIMEOUT), w: seg(ABIERTO), fm: p.fallos_max, max: H, ...vars });
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars: Record<string, string | number> = {}): void => mando?.narrar(R(clave, vars));

  let proteccion: Proteccion = 'corte';
  let ritmo = p.ritmo;
  const nuevo = () => ({
    bCaido: false,
    hilos: Array<Llamada | null>(H).fill(null),
    cb: 'cerrado' as Disyuntor,
    fallos: 0,
    espera: 0,
    prueba: -1,
    ok: 0, tmo: 0, rap: 0, bloq: 0,
    invitar: true, auto: false,
  });
  let S = nuevo();

  /* --------------------------------------------------------------- marco -- */

  let capaFondo: SVGGElement;
  let capaFija: SVGGElement;
  let capaAnim: SVGGElement;
  let G: ReturnType<typeof geometria>;
  let casillas: Casilla[] = [];
  let gA: SVGRectElement;
  let gB: SVGGElement;
  let rB: SVGRectElement;
  let tBestado: SVGTextElement;
  let gCb: SVGGElement;
  let palanca: SVGLineElement;
  let cbCaja: SVGRectElement;
  let cbTxt: SVGTextElement;
  let cbBarra: SVGRectElement;
  let vivos = 0;

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'hilos', etiqueta: R('cb_m_hilos'), barra: true },
    { id: 'ok', etiqueta: R('cb_m_ok') },
    { id: 'tmo', etiqueta: R('cb_m_tmo') },
    { id: 'rap', etiqueta: R('cb_m_rap') },
    { id: 'bloq', etiqueta: R('cb_m_bloq') },
  ]);

  function geometria(estrecho: boolean) {
    if (!estrecho) {
      const slot = (k: number) => ({ x: 186 + (k % 3) * 60, y: 118 + Math.floor(k / 3) * 48, w: 50, h: 34 });
      return {
        estrecho, slot,
        cli: { x: 24, y: 64, w: 90, h: 48 },
        A: { x: 176, y: 36, w: 190, h: 176 },
        B: { x: 560, y: 48, w: 120, h: 80 },
        cb: { x: 410, y: 70, w: 76, h: 36 },
        P: {
          cli: { x: 114, y: 88 }, aIn: { x: 176, y: 88 }, aOut: { x: 366, y: 88 },
          cbA: { x: 410, y: 88 }, cbB: { x: 486, y: 88 }, bIn: { x: 560, y: 88 },
          park: (i: number): Punto => ({ x: 528, y: 88 + (i - (H - 1) / 2) * 16 }),
        },
        lineas: [[114, 88, 176, 88], [366, 88, 410, 88], [486, 88, 560, 88]] as number[][],
        cbTxt: { x: 448, y: 124, a: 'middle' as const },
        cbBarra: { x: 410, y: 136, w: 76 },
        tit: [] as Array<{ x: number; y: number; clave: string }>,
        tA: { x: 271, y: 56 },
        tB: { x: 620, y: 68, y2: 100 },
      };
    }
    const slot = (k: number) => ({ x: 52 + k * 44, y: 124, w: 36, h: 32 });
    return {
      estrecho, slot,
      cli: { x: 130, y: 12, w: 100, h: 40 },
      A: { x: 40, y: 84, w: 280, h: 94 },
      B: { x: 100, y: 296, w: 160, h: 56 },
      cb: { x: 156, y: 212, w: 48, h: 28 },
      P: {
        cli: { x: 180, y: 52 }, aIn: { x: 180, y: 84 }, aOut: { x: 180, y: 178 },
        cbA: { x: 180, y: 212 }, cbB: { x: 180, y: 240 }, bIn: { x: 180, y: 296 },
        park: (i: number): Punto => ({ x: 180 + (i - (H - 1) / 2) * 20, y: 272 }),
      },
      lineas: [[180, 52, 180, 84], [180, 178, 180, 212], [180, 240, 180, 296]] as number[][],
      cbTxt: { x: 214, y: 226, a: 'start' as const },
      cbBarra: { x: 156, y: 246, w: 48 },
      tit: [] as Array<{ x: number; y: number; clave: string }>,
      tA: { x: 180, y: 102 },
      tB: { x: 180, y: 312, y2: 336 },
    };
  }

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    G = geometria(e.estrecho);
    capaFondo = nodo('g');
    capaFija = nodo('g');
    capaAnim = nodo('g', { 'pointer-events': 'none' });
    e.g.append(capaFondo, capaFija, capaAnim);
    vivos = 0;
    for (const t of G.tit) texto(capaFondo, t.x, t.y, R(t.clave), 'm-txt m-tit');
    for (const l of G.lineas) capaFondo.append(nodo('line', { x1: l[0]!, y1: l[1]!, x2: l[2]!, y2: l[3]!, class: 'm-linea m-fino' }));

    // El cliente: lo que se toca para enviar una petición.
    const c = nodo('g');
    if (S.invitar) c.append(nodo('rect', { x: G.cli.x - 6, y: G.cli.y - 6, width: G.cli.w + 12, height: G.cli.h + 12, rx: 12, class: 'm-latir' }));
    c.append(nodo('rect', { x: G.cli.x, y: G.cli.y, width: G.cli.w, height: G.cli.h, rx: 8, class: 'm-forma m-tinte m-ac' }));
    c.append(nodo('rect', { x: G.cli.x - 3, y: G.cli.y - 3, width: G.cli.w + 6, height: G.cli.h + 6, rx: 10, class: 'm-foco' }));
    texto(c, G.cli.x + G.cli.w / 2, G.cli.y + G.cli.h / 2 + 1, R('cb_cliente'), 'm-txt m-neg');
    tocable(c, R('cb_aria_cliente'), () => guion.tocar(() => enviar()));
    capaFija.append(c);

    // A y sus hilos.
    gA = nodo('rect', { x: G.A.x, y: G.A.y, width: G.A.w, height: G.A.h, rx: 10, class: 'm-forma' });
    capaFija.append(gA);
    texto(capaFija, G.tA.x, G.tA.y, R('cb_a'), 'm-txt m-neg');
    casillas = [];
    for (let k = 0; k < H; k++) {
      const s = G.slot(k);
      const r = nodo('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 6, class: 'm-forma m-fino m-hueco' });
      const bar = nodo('rect', { x: s.x + 6, y: s.y + s.h - 8, width: 0, height: 3, rx: 1.5, class: 'm-barra' });
      capaFija.append(r, bar);
      const t = texto(capaFija, s.x + s.w / 2, s.y + s.h / 2 - 3, '', 'm-txt m-sec m-mono');
      casillas.push({ r, bar, t });
    }

    // El cortacircuitos: un interruptor en el camino de A a B. Solo existe con esa protección.
    gCb = nodo('g');
    cbCaja = nodo('rect', { x: G.cb.x, y: G.cb.y, width: G.cb.w, height: G.cb.h, rx: 8, class: 'm-forma' });
    gCb.append(cbCaja);
    gCb.append(nodo('circle', { cx: G.P.cbA.x, cy: G.P.cbA.y, r: 4, class: 'm-sol' }), nodo('circle', { cx: G.P.cbB.x, cy: G.P.cbB.y, r: 4, class: 'm-sol' }));
    palanca = nodo('line', { x1: G.P.cbA.x, y1: G.P.cbA.y, x2: G.P.cbB.x, y2: G.P.cbB.y, class: 'm-suelo' });
    gCb.append(palanca);
    cbTxt = texto(gCb, G.cbTxt.x, G.cbTxt.y, '', 'm-txt m-neg', G.cbTxt.a);
    cbBarra = nodo('rect', { x: G.cbBarra.x, y: G.cbBarra.y, width: 0, height: 3, rx: 1.5, class: 'm-barra' });
    gCb.append(cbBarra);
    capaFija.append(gCb);

    // B: tocable, se tumba y se recupera.
    gB = nodo('g');
    rB = nodo('rect', { x: G.B.x, y: G.B.y, width: G.B.w, height: G.B.h, rx: 10, class: 'm-forma' });
    gB.append(rB, nodo('rect', { x: G.B.x - 3, y: G.B.y - 3, width: G.B.w + 6, height: G.B.h + 6, rx: 12, class: 'm-foco' }));
    texto(gB, G.tB.x, G.tB.y, R('cb_b'), 'm-txt m-neg');
    tBestado = texto(gB, G.tB.x, G.tB.y2, '', 'm-txt m-sec');
    tocable(gB, '', () => guion.tocar(() => alternarB()));
    capaFija.append(gB);

    // Las llamadas que siguen esperando a B tras un redibujado (cambio de ancho).
    S.hilos.forEach((h, k) => {
      if (h?.parada) {
        const d = punto('m-punto m-neutro');
        d.setAttribute('transform', `translate(${G.P.park(k).x},${G.P.park(k).y})`);
        h.dot = d;
      }
    });
    refrescar();
  }

  /* --------------------------------------------------------- estado → dibujo -- */

  function refrescar(): void {
    const ocupados = S.hilos.filter(Boolean).length;
    S.hilos.forEach((h, k) => {
      const c = casillas[k];
      if (!c) return;
      if (!h) {
        c.r.setAttribute('class', 'm-forma m-fino m-disc m-hueco');
        c.bar.setAttribute('width', '0');
        c.t.textContent = '';
        return;
      }
      const atascada = h.parada;
      c.r.setAttribute('class', atascada ? 'm-forma m-senal' : 'm-forma m-tinte m-ac');
      c.t.textContent = `${k + 1}`;
      const s = G.slot(k);
      c.bar.setAttribute('width', proteccion !== 'ninguna' && atascada ? String(Math.max(0, (s.w - 12) * (1 - h.edad / TIMEOUT))) : '0');
    });
    rB.setAttribute('class', S.bCaido ? 'm-forma m-senal m-disc' : 'm-forma m-tinte m-ac');
    tBestado.textContent = R(S.bCaido ? 'cb_b_caido' : 'cb_b_sano');
    gB.setAttribute('aria-label', R(S.bCaido ? 'cb_aria_b_caido' : 'cb_aria_b_sano'));
    gA.setAttribute('class', ocupados === H ? 'm-forma m-senal' : 'm-forma');

    gCb.style.display = proteccion === 'corte' ? '' : 'none';
    const a = G.P.cbA, b = G.P.cbB;
    const dx = b.x - a.x, dy = b.y - a.y;
    const largo = Math.hypot(dx, dy);
    // El hueco se abre hacia arriba (camino horizontal) o hacia la izquierda (vertical): nunca sobre el rótulo.
    const nx = dx === 0 ? -1 : 0, ny = dx === 0 ? 0 : -1;
    // Cerrado: la palanca cierra el hueco. Abierto: se levanta. Semiabierto: a medio camino, discontinua.
    const f = S.cb === 'cerrado' ? { l: 1, o: 0 } : S.cb === 'abierto' ? { l: 0.9, o: 0.22 } : { l: 0.96, o: 0.1 };
    palanca.setAttribute('x2', String(a.x + dx * f.l + nx * f.o * largo));
    palanca.setAttribute('y2', String(a.y + dy * f.l + ny * f.o * largo));
    palanca.setAttribute('class', S.cb === 'semi' ? 'm-suelo m-disc' : 'm-suelo');
    cbCaja.setAttribute('class', S.cb === 'cerrado' ? 'm-forma m-fino' : 'm-forma m-senal');
    cbTxt.textContent = R(S.cb === 'cerrado' ? 'cb_est_cerrado' : S.cb === 'abierto' ? 'cb_est_abierto' : 'cb_est_semi');
    cbBarra.setAttribute('width', String(S.cb === 'abierto' ? G.cbBarra.w * Math.max(0, 1 - S.espera / ABIERTO) : 0));

    medidores.poner('hilos', R('cb_hilos', { n: ocupados }), ocupados / H, ocupados === H);
    medidores.poner('ok', String(S.ok));
    medidores.poner('tmo', String(S.tmo));
    medidores.poner('rap', String(S.rap));
    medidores.poner('bloq', String(S.bloq), undefined, S.bloq > 0);
  }

  /* ------------------------------------------------------------- el tiempo -- */

  /** Hace pasar `ms` de reloj, en pasos de 100 ms para que un salto largo dé lo mismo que verlo pasar. */
  function pasar(ms: number): void {
    let resto = ms;
    while (resto > 0) {
      const dt = Math.min(100, resto);
      resto -= dt;
      S.hilos.forEach((h, k) => {
        if (!h) return;
        h.edad += dt;
        if (h.parada && proteccion !== 'ninguna' && h.edad >= TIMEOUT) agotar(k);
      });
      if (S.cb === 'abierto') {
        S.espera += dt;
        if (S.espera >= ABIERTO) { S.cb = 'semi'; S.prueba = -1; narrar('cb_ev_semi'); }
      }
    }
  }
  const reloj = window.setInterval(() => {
    if (!mando?.enManual() || !G) return;
    if (!S.hilos.some(Boolean) && S.cb !== 'abierto') return;
    pasar(100);
    refrescar();
  }, 100);

  /** Pasa el tiempo `ms` de golpe (en el guion): el avance se ve en las barras. */
  async function avanzar(ms: number): Promise<void> {
    let hecho = 0;
    await motor.tween(900, (t) => {
      const total = ms * t;
      pasar(total - hecho);
      hecho = total;
      refrescar();
    });
  }

  /* ----------------------------------------------------------------- viajes -- */

  /** Un punto que viaja. Hay un máximo de vivos: lo comprueba el tráfico. */
  function punto(clase: string): SVGGElement {
    const g = nodo('g');
    g.append(nodo('circle', { r: 7, class: clase }));
    capaAnim.append(g);
    vivos++;
    return g;
  }
  const quitar = (g: SVGGElement): void => { g.remove(); vivos = Math.max(0, vivos - 1); };
  /** Píxeles de pantalla por unidad de diseño, para que la velocidad sea la misma en cualquier ancho. */
  const escalaDe = (): number => marco.W() / (G.estrecho ? ESTRECHA.ancho : ANCHA.ancho);
  const viaja = (g: SVGGElement, pts: Punto[], velocidad = 0.55): Promise<void> => motor.viajar(g, pts, velocidad / escalaDe());
  const colorear = (g: SVGGElement, clase: string): void => g.firstElementChild?.setAttribute('class', clase);

  async function puf(en: Punto): Promise<void> {
    const c = nodo('circle', { cx: en.x, cy: en.y, r: 8, class: 'm-onda' });
    capaAnim.append(c);
    try { await motor.tween(450, (t) => { c.setAttribute('r', String(8 + t * 22)); c.setAttribute('opacity', String(1 - t)); }); } finally { c.remove(); }
  }

  /** La respuesta (o el error) vuelve de A al cliente sin que nadie la espere. */
  function devolver(desde: Punto[], clase: string, existente?: SVGGElement): void {
    if (!existente && vivos >= p.max_puntos * 2) return;
    const d = existente ?? punto(clase);
    if (existente) colorear(d, clase);
    void motor.ejecutar(async () => {
      try { await viaja(d, desde, 0.7); } finally { quitar(d); }
    });
  }
  const vuelta = (): Punto[] => [G.P.cbB, G.P.cbA, G.P.aOut, G.P.aIn, G.P.cli];

  /* ------------------------------------------------------------ operaciones -- */

  /** La llamada del hilo `k` ha vuelto bien: el hilo queda libre. */
  function exito(k: number): void {
    S.hilos[k] = null;
    S.ok++;
    if (proteccion === 'corte') {
      S.fallos = 0;
      if (S.prueba === k) { S.cb = 'cerrado'; S.prueba = -1; narrar('cb_ev_cierra'); }
    }
  }

  /** Se acabó el plazo del hilo `k` sin respuesta de B. */
  function agotar(k: number): void {
    const h = S.hilos[k];
    if (!h) return;
    S.hilos[k] = null;
    S.tmo++;
    const donde = G.P.park(k);
    if (h.dot) { colorear(h.dot, 'm-punto m-senal'); devolver([donde, ...vuelta()], 'm-punto m-senal', h.dot); }
    void puf(donde);
    if (proteccion !== 'corte') { if (!S.auto) narrar('cb_timeout'); return; }
    S.fallos++;
    if (S.prueba === k) { S.cb = 'abierto'; S.espera = 0; S.prueba = -1; narrar('cb_ev_reabre'); }
    else if (S.cb === 'cerrado' && S.fallos >= p.fallos_max) { S.cb = 'abierto'; S.espera = 0; narrar('cb_ev_abre'); }
    else if (!S.auto) narrar('cb_timeout_corte', { f: S.fallos });
  }

  async function enviar(silencio = false): Promise<void> {
    S.invitar = false;
    capaFija.querySelectorAll('.m-latir').forEach((x) => x.remove());
    const d = punto('m-punto');
    let entregado = false;
    try {
      await viaja(d, [G.P.cli, G.P.aIn, G.P.aOut]);

      // El cortacircuitos abierto (o ya probando) falla al instante: ni hilo ni llamada.
      if (proteccion === 'corte' && (S.cb === 'abierto' || (S.cb === 'semi' && S.prueba >= 0))) {
        await viaja(d, [G.P.aOut, G.P.cbA], 0.8);
        colorear(d, 'm-punto m-senal');
        S.rap++;
        destello(cbCaja, 'm-agitar');
        refrescar();
        if (!silencio) narrar('cb_rechaza');
        await viaja(d, [G.P.cbA, G.P.aOut, G.P.aIn, G.P.cli], 0.9);
        return;
      }

      const libre = S.hilos.findIndex((h) => !h);
      if (libre < 0) {
        colorear(d, 'm-punto m-senal');
        S.bloq++;
        destello(gA, 'm-agitar');
        refrescar();
        if (!silencio) narrar('cb_satura');
        await viaja(d, [G.P.aOut, G.P.aIn, G.P.cli], 0.9);
        return;
      }

      const h: Llamada = { edad: 0, parada: false, dot: null };
      S.hilos[libre] = h;
      const probando = proteccion === 'corte' && S.cb === 'semi';
      if (probando) S.prueba = libre;
      refrescar();
      await viaja(d, [G.P.aOut, G.P.cbA, G.P.cbB, G.P.park(libre)]);
      if (S.hilos[libre] !== h) return;

      if (S.bCaido) {
        // B no responde: la llamada se queda en el aire y el hilo con ella.
        h.parada = true;
        h.dot = d;
        entregado = true;
        colorear(d, 'm-punto m-neutro');
        refrescar();
        if (!silencio) narrar(probando ? 'cb_ev_prueba' : `cb_espera_${proteccion}`, { h: S.hilos.filter(Boolean).length });
        return;
      }
      await viaja(d, [G.P.park(libre), G.P.bIn]);
      destello(rB, 'm-rebote');
      await viaja(d, [G.P.bIn, ...vuelta().slice(0, 3)]);
      if (S.hilos[libre] !== h) return;
      const cerraba = S.prueba === libre;
      exito(libre);
      refrescar();
      if (!silencio && !cerraba) narrar('cb_ok');
      await viaja(d, [G.P.aOut, G.P.aIn, G.P.cli]);
    } finally {
      if (!entregado) quitar(d);
    }
  }

  function alternarB(): void {
    if (S.bCaido) recuperar(); else caer();
  }

  function caer(): void {
    S.bCaido = true;
    destello(rB, 'm-agitar');
    rotularBoton(mando?.boton('caer'), R('cb_btn_recuperar'), 'sumar');
    refrescar();
    narrar('cb_ev_caer');
  }

  function recuperar(): void {
    S.bCaido = false;
    rotularBoton(mando?.boton('caer'), R('cb_btn_caer'), 'salir');
    let n = 0;
    S.hilos.forEach((h, k) => {
      if (!h?.parada) return;
      n++;
      if (h.dot) devolver([G.P.park(k), ...vuelta()], 'm-punto', h.dot);
      exito(k);
    });
    destello(rB, 'm-rebote');
    refrescar();
    narrar(n ? 'cb_ev_recuperar' : 'cb_ev_recuperar_0', { n });
  }

  async function rafaga(n: number): Promise<void> {
    const envios: Array<Promise<void>> = [];
    for (let i = 0; i < n; i++) {
      envios.push(motor.ejecutar(() => enviar(true)));
      await motor.dormir(220);
    }
    await Promise.all(envios);
    narrar('cb_rafaga', { n, h: S.hilos.filter(Boolean).length, b: S.bloq, q: S.rap });
  }

  /* -------------------------------------------------------------- el tráfico -- */

  let temporizador = 0;
  let ultimoResumen = 0;
  let enviadas = 0;

  function trafico(on: boolean): void {
    S.auto = on;
    const b = mando?.boton('trafico');
    b?.setAttribute('aria-pressed', String(on));
    rotularBoton(b, R(on ? 'cb_btn_parar' : 'cb_btn_trafico'), on ? 'pausa' : 'play');
    clearInterval(temporizador);
    if (!on) return;
    enviadas = 0;
    ultimoResumen = Date.now();
    temporizador = window.setInterval(() => {
      // Con demasiados puntos vivos se espera: el DOM no puede crecer sin límite.
      if (vivos < p.max_puntos) { enviadas++; void motor.ejecutar(() => enviar(true)); }
      if (Date.now() - ultimoResumen > 3000) {
        narrar('cb_trafico', { r: ritmo, h: S.hilos.filter(Boolean).length, e: S.tmo, q: S.rap, b: S.bloq });
        ultimoResumen = Date.now();
      }
    }, 1000 / ritmo);
  }

  /* -------------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    trafico(false);
    S = nuevo();
    rotularBoton(mando?.boton('caer'), R('cb_btn_caer'), 'salir');
    if (marco.W()) { marco.capa.replaceChildren(); dibujar(); }
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: () => p.guiones[proteccion],
    mando: () => mando,
    acciones: {
      intro: async () => { narrar('cb_intro'); },
      enviar: async () => enviar(),
      rafaga: async (n) => rafaga(Number(n)),
      caer: async () => { caer(); },
      recuperar: async () => { recuperar(); },
      esperar: async (s) => {
        narrar('cb_pasa', { s: Number(s) });
        await avanzar(Number(s) * 1000);
      },
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'proteccion', etiqueta: R('cb_ctl_proteccion'), valor: proteccion, envolver: true,
      opciones: [{ id: 'ninguna', etiqueta: R('cb_pr_ninguna') }, { id: 'timeout', etiqueta: R('cb_pr_timeout') }, { id: 'corte', etiqueta: R('cb_pr_corte') }],
      alCambiar(v) { proteccion = v as Proteccion; },
    },
    {
      tipo: 'deslizador', id: 'ritmo', etiqueta: R('cb_ctl_ritmo'), min: 1, max: 4, paso: 1, valor: ritmo,
      formato: (v) => R('cb_fmt_ritmo', { n: v }),
      alCambiar(v) { ritmo = v; if (S.auto) trafico(true); },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 3000,
    acciones: [
      { id: 'caer', etiqueta: R('cb_btn_caer'), icono: 'salir', alPulsar: () => guion.tocar(() => alternarB()) },
      { id: 'trafico', etiqueta: R('cb_btn_trafico'), icono: 'play', alPulsar: () => guion.tocar(() => trafico(!S.auto), { turno: false }) },
    ],
  });
  mando.boton('trafico')?.setAttribute('aria-pressed', 'false');

  cerrarPieza(contenedor, p);
  dibujar();

  return {
    destruir(): void {
      clearInterval(reloj);
      clearInterval(temporizador);
      motor.destruir();
      medidores.destruir();
      marco.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}

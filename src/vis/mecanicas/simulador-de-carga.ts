/**
 * Mecánica «simulador-de-carga»: tráfico, reparto, caché y caídas, segundo a segundo.
 *
 * Es una simulación DETERMINISTA: el estado de cada segundo se calcula desde el segundo 0 con el
 * mismo generador de números pseudoaleatorios, la configuración elegida y los eventos que el
 * visitante ha provocado («tirar un servidor», «tumbar el destino»). Eso permite que la reproducción
 * sea la de siempre —los controles comunes avanzan y retroceden por segundos— y que un mismo
 * escenario se pueda volver a ver igual. Con movimiento reducido se muestra el último segundo y se
 * recorre a mano.
 *
 *  - `escenario: "balanceo"`: un balanceador reparte peticiones de coste desigual entre servidores.
 *  - `escenario: "cache"`: lecturas y escrituras contra una caché y una base de datos.
 *  - `escenario: "circuito"`: un servicio que llama a otro caído, con timeout y cortacircuitos.
 *
 * El dibujo es SVG, no canvas: son decenas de elementos, no miles, y así cada pieza sigue siendo
 * enfocable y legible por un lector de pantalla.
 */

import { crearMando, type Control, type Mando } from '../controles';
import type { Visualizacion } from '../lenguaje';
import { caja, cerrarPieza, circulo, crearMarco, envolver, lector, linea, texto, type ParamsBase } from './marco';

export interface ParametrosCarga extends ParamsBase {
  escenario: 'balanceo' | 'cache' | 'circuito';
  rotulos: Record<string, string>;
  /** Eventos que ya trae el escenario, como «el destino cae en el segundo 5». */
  eventos?: Array<{ tick: number; tipo: string }>;
}

type Vars = Record<string, string | number>;
type Lector = (c: string, v?: Vars) => string;
interface Evento { tick: number; tipo: string }
interface Ctx { g: SVGGElement; W: number; H: number; est: boolean; R: Lector; flecha: string }
interface Escenario {
  total(): number;
  alto(W: number, est: boolean): number;
  dibujar(c: Ctx, i: number): void;
  texto(i: number): string;
  controles(cambio: () => void): Control[];
  acciones(): Array<{ etiqueta: string; tipo: string }>;
  evento(tipo: string, tick: number): void;
  limpiar(): void;
}

const DURACION = 40;

function mulberry32(a: number): () => number {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------------------------------------------- balanceo -- */

interface Srv { id: string; vivo: boolean; cola: number }
interface FLB { srv: Srv[]; llegan: number[]; acept: number; rech: number; rechTick: number; llegaron: number; ev?: { tipo: string; s: string; n: number } }
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];
const CAP_SRV = 4;
const LIMITE_COLA = 14;

function escenarioBalanceo(p: ParametrosCarga, R: Lector): Escenario {
  const cfg = { reparto: 'rr', trafico: 5 };
  const usuario: Evento[] = [];
  let frames: FLB[] = [];

  function simular(): void {
    const todos = [...(p.eventos ?? []), ...usuario];
    const srv: Srv[] = LETRAS.slice(0, 3).map((id) => ({ id, vivo: true, cola: 0 }));
    let acept = 0; let rech = 0; let rr = 0;
    frames = [];
    for (let t = 0; t <= DURACION; t++) {
      let ev: FLB['ev'];
      for (const e of todos.filter((x) => x.tick === t)) {
        if (e.tipo === 'mas') {
          const libre = LETRAS.find((id) => !srv.some((s) => s.id === id));
          const muerto = srv.find((s) => !s.vivo);
          if (libre) { srv.push({ id: libre, vivo: true, cola: 0 }); ev = { tipo: 'mas', s: libre, n: srv.filter((s) => s.vivo).length }; }
          else if (muerto) { muerto.vivo = true; muerto.cola = 0; ev = { tipo: 'mas', s: muerto.id, n: srv.filter((s) => s.vivo).length }; }
        } else if (e.tipo === 'tirar') {
          const vivos = srv.filter((s) => s.vivo);
          if (vivos.length) {
            const v = vivos.reduce((a, b) => (b.cola > a.cola ? b : a));
            ev = { tipo: 'tirar', s: v.id, n: v.cola };
            rech += Math.ceil(v.cola / 2);
            v.vivo = false; v.cola = 0;
          }
        }
      }
      const rng = mulberry32(1000 + t * 7);
      const llegan = srv.map(() => 0);
      let rechTick = 0;
      for (let k = 0; k < cfg.trafico; k++) {
        const coste = 1 + Math.floor(rng() * 3);
        const vivos = srv.map((s, i) => ({ s, i })).filter((x) => x.s.vivo);
        if (!vivos.length) { rechTick++; continue; }
        let elegido: { s: Srv; i: number };
        if (cfg.reparto === 'rr') { elegido = vivos[rr % vivos.length]!; rr++; }
        else elegido = vivos.reduce((a, b) => (b.s.cola < a.s.cola ? b : a));
        if (elegido.s.cola + coste > LIMITE_COLA) { rechTick++; continue; }
        elegido.s.cola += coste;
        llegan[elegido.i]!++;
        acept++;
      }
      rech += rechTick;
      frames.push({ srv: srv.map((s) => ({ ...s })), llegan, acept, rech, rechTick, llegaron: cfg.trafico, ev });
      for (const s of srv) if (s.vivo) s.cola = Math.max(0, s.cola - CAP_SRV);
    }
  }
  simular();

  return {
    total: () => frames.length,
    alto: () => 300,
    limpiar() { usuario.length = 0; simular(); },
    evento(tipo, tick) { usuario.push({ tick, tipo }); simular(); },
    acciones: () => [{ etiqueta: R('acc_mas'), tipo: 'mas' }, { etiqueta: R('acc_tirar'), tipo: 'tirar' }],
    controles(cambio) {
      return [
        {
          tipo: 'opciones', id: 'reparto', etiqueta: R('ctl_reparto'),
          opciones: [{ id: 'rr', etiqueta: R('rep_rr') }, { id: 'lc', etiqueta: R('rep_lc') }], valor: cfg.reparto,
          alCambiar(v) { cfg.reparto = v; simular(); cambio(); },
        },
        {
          tipo: 'deslizador', id: 'trafico', etiqueta: R('ctl_trafico'), min: 1, max: 12, valor: cfg.trafico,
          formato: (v) => R('fmt_trafico', { n: v }),
          alCambiar(v) { cfg.trafico = v; simular(); cambio(); },
        },
      ];
    },
    texto(i) {
      const f = frames[Math.min(i, frames.length - 1)]!;
      if (f.ev?.tipo === 'tirar') return R('lb_tira', { s: f.ev.s, n: f.ev.n, k: f.srv.filter((s) => s.vivo).length });
      if (f.ev?.tipo === 'mas') return R('lb_mas', { s: f.ev.s, k: f.ev.n });
      const vivos = f.srv.filter((s) => s.vivo);
      if (!vivos.length) return R('lb_sin');
      const peor = vivos.reduce((a, b) => (b.cola > a.cola ? b : a));
      if (f.rechTick > 0) return R('lb_satura', { t: i, e: f.rechTick });
      return R('lb_normal', { t: i, n: f.llegaron, s: peor.id, c: peor.cola });
    },
    dibujar({ g, W, H, R: Rr, flecha }, i) {
      const f = frames[Math.min(i, frames.length - 1)]!;
      texto(g, 8, 12, Rr('lb_metricas', { a: f.acept, e: f.rech }), 'd-sub d-cab', 'start');
      const filas = Math.max(3, f.srv.length);
      const rh = Math.min(40, (H - 36) / filas);
      const lbW = Math.min(84, W * 0.22);
      const y0 = 28;
      const altoTotal = filas * rh;
      const lbY = y0 + altoTotal / 2 - 20;
      caja(g, 8, lbY, lbW, 40, 'forma rol-acento', 8);
      texto(g, 8 + lbW / 2, lbY + 20, Rr('lb_balanceador'), 'd-sub d-cab');
      const sx = Math.max(8 + lbW + 60, W * 0.4);
      const barX = sx + 22;
      const barW = W - barX - 8;
      f.srv.forEach((s, k) => {
        const cy = y0 + k * rh + rh / 2;
        linea(g, 8 + lbW, lbY + 20, sx - 14, cy, `d-enlace${s.vivo && f.llegan[k]! > 0 ? ' on' : ''}${s.vivo ? '' : ' punteado'}`, { 'stroke-width': s.vivo && f.llegan[k]! > 0 ? 2.5 : 1.5 });
        for (let d = 0; d < Math.min(f.llegan[k]!, 5); d++) {
          const u = 0.25 + d * 0.15;
          circulo(g, 8 + lbW + (sx - 14 - 8 - lbW) * u, lbY + 20 + (cy - lbY - 20) * u, 3.5, 'mq-punto mq-senal');
        }
        circulo(g, sx, cy, 13, s.vivo ? 'forma' : 'forma n-error-forma');
        texto(g, sx, cy, s.id, 'd-sub d-cab');
        caja(g, barX, cy - 9, barW, 18, `forma${s.vivo ? '' : ' mq-dim'}`, 4);
        if (s.vivo && s.cola > 0) {
          const w = Math.max(6, (s.cola / LIMITE_COLA) * (barW - 4));
          caja(g, barX + 2, cy - 7, w, 14, `forma ${s.cola / LIMITE_COLA > 0.7 ? 'mq-on' : 'mq-ok'}`, 3);
        }
        texto(g, barX + barW - 6, cy, s.vivo ? String(s.cola) : Rr('lb_caido'), 'd-sub d-cab d-halo', 'end');
      });
      void flecha;
    },
  };
}

/* ------------------------------------------------------------------- caché -- */

/** Margen lateral del lienzo de Caché y fila donde empiezan las estadísticas. */
const MX = 14;
const Y_METRICAS = 190;

/**
 * Las estadísticas, en una línea si caben y, si no, una por línea (nunca partidas a mitad de una cifra).
 * Se mide con las cifras más anchas posibles para que el alto del lienzo no cambie con los números.
 */
function metricas(W: number, R: Lector, v: { p: number | string; q: number; s: number } = { p: 100, q: 999, s: 99 }): string[] {
  const peor = R('ca_metricas', { p: 100, q: 999, s: 99 });
  const cabe = envolver(peor, W - 2 * MX, 13).length === 1;
  const partes = R('ca_metricas', v).split(' · ');
  return cabe ? [partes.join(' · ')] : partes;
}

interface FCA { cache: Array<{ v: number; edad: number } | null>; db: number[]; lect: number; hits: number; dbq: number; stale: number; tick: { l: number; e: number; h: number; s: number }; vaciada: boolean }
const CLAVES = 6;
const TTL = 6;
const PESOS = [0.38, 0.24, 0.16, 0.1, 0.07, 0.05];

function escenarioCache(p: ParametrosCarga, R: Lector): Escenario {
  const cfg = { politica: 'invalidar', escrituras: 10 };
  const usuario: Evento[] = [];
  let frames: FCA[] = [];

  function simular(): void {
    const todos = [...(p.eventos ?? []), ...usuario];
    const cache: FCA['cache'] = Array(CLAVES).fill(null);
    const db = Array<number>(CLAVES).fill(1);
    let lect = 0; let hits = 0; let dbq = 0; let stale = 0;
    frames = [];
    for (let t = 0; t <= DURACION; t++) {
      let vaciada = false;
      if (todos.some((e) => e.tick === t && e.tipo === 'vaciar')) { cache.fill(null); vaciada = true; }
      const rng = mulberry32(500 + t * 13);
      const tick = { l: 0, e: 0, h: 0, s: 0 };
      for (let k = 0; k < 6; k++) {
        const r = rng();
        let acum = 0; let clave = 0;
        const u = rng();
        for (let j = 0; j < CLAVES; j++) { acum += PESOS[j]!; if (u <= acum) { clave = j; break; } }
        if (r * 100 < cfg.escrituras) {
          tick.e++; db[clave]!++; dbq++;
          if (cfg.politica === 'invalidar') cache[clave] = null;
        } else {
          tick.l++; lect++;
          const c = cache[clave];
          if (c) { hits++; tick.h++; if (c.v !== db[clave]) { stale++; tick.s++; } }
          else { dbq++; cache[clave] = { v: db[clave]!, edad: 0 }; }
        }
      }
      frames.push({ cache: cache.map((c) => (c ? { ...c } : null)), db: db.slice(), lect, hits, dbq, stale, tick, vaciada });
      for (let j = 0; j < CLAVES; j++) {
        const c = cache[j];
        if (!c) continue;
        c.edad++;
        if (cfg.politica === 'ttl' && c.edad >= TTL) cache[j] = null;
      }
    }
  }
  simular();

  return {
    total: () => frames.length,
    // El alto sale del contenido: rejilla de ranuras y, debajo, las estadísticas (sin hueco entre ambas).
    alto: (W) => Y_METRICAS + metricas(W, R).length * 17 + 16,
    limpiar() { usuario.length = 0; simular(); },
    evento(tipo, tick) { usuario.push({ tick, tipo }); simular(); },
    acciones: () => [{ etiqueta: R('acc_vaciar'), tipo: 'vaciar' }],
    controles(cambio) {
      return [
        {
          tipo: 'opciones', id: 'politica', etiqueta: R('ctl_politica'),
          opciones: [{ id: 'invalidar', etiqueta: R('pol_invalidar') }, { id: 'ttl', etiqueta: R('pol_ttl') }], valor: cfg.politica,
          alCambiar(v) { cfg.politica = v; simular(); cambio(); },
        },
        {
          tipo: 'deslizador', id: 'escrituras', etiqueta: R('ctl_escrituras'), min: 0, max: 60, paso: 5, valor: cfg.escrituras,
          formato: (v) => `${v} %`,
          alCambiar(v) { cfg.escrituras = v; simular(); cambio(); },
        },
      ];
    },
    texto(i) {
      const f = frames[Math.min(i, frames.length - 1)]!;
      let s = f.vaciada ? R('ca_vacia') + ' ' : '';
      s += R('ca_tick', { t: i, l: f.tick.l, h: f.tick.h, e: f.tick.e });
      if (f.tick.s > 0) s += ' ' + R('ca_obsoleta', { s: f.tick.s });
      return s;
    },
    dibujar({ g, W, R: Rr, flecha }, i) {
      const f = frames[Math.min(i, frames.length - 1)]!;
      const bw = Math.min(100, (W - 2 * MX - 24) / 3);
      const xs = [MX, (W - bw) / 2, W - bw - MX];
      const y = 18;
      const nombres = ['ca_cliente', 'ca_cache', 'ca_bd'];
      xs.forEach((x, k) => {
        caja(g, x, y, bw, 40, `forma${k === 1 ? ' rol-acento' : ''}`, 8);
        texto(g, x + bw / 2, y + 20, Rr(nombres[k]!), 'd-sub d-cab');
      });
      linea(g, xs[0]! + bw, y + 20, xs[1]!, y + 20, 'd-enlace', { 'marker-end': `url(#${flecha})` });
      linea(g, xs[1]! + bw, y + 20, xs[2]!, y + 20, ['d-enlace', ...(f.tick.l - f.tick.h + f.tick.e > 0 ? ['on'] : []), 'punteado'].join(' '), { 'marker-end': `url(#${flecha})` });
      const cw = (W - 2 * MX) / CLAVES;
      const yc = 92;
      texto(g, MX, yc - 14, Rr('ca_contenido'), 'd-sub d-cab', 'start');
      for (let j = 0; j < CLAVES; j++) {
        const c = f.cache[j];
        const obsoleta = c && c.v !== f.db[j];
        caja(g, MX + j * cw + 2, yc, cw - 4, 36, `forma${!c ? ' mq-dim' : obsoleta ? ' mq-borde' : ' mq-ok'}`, 6);
        texto(g, MX + j * cw + cw / 2, yc + 18, c ? `v${c.v}` : '·', 'd-sub d-cab');
        texto(g, MX + j * cw + cw / 2, yc + 36 + 12, `K${j + 1}`, 'd-sub');
        texto(g, MX + j * cw + cw / 2, yc + 36 + 28, `BD v${f.db[j]}`, 'd-sub');
      }
      const tasa = f.lect ? Math.round((f.hits / f.lect) * 100) : 0;
      metricas(W, Rr, { p: f.lect ? tasa : '—', q: f.dbq, s: f.stale }).forEach((l, k) => texto(g, MX, Y_METRICAS + 8 + k * 17, l, 'd-sub d-cab', 'start'));
    },
  };
}

/* ------------------------------------------------------------- cortacircuito -- */

interface FCB { bUp: boolean; hilos: number; ok: number; tmo: number; rap: number; bloq: number; estado: 'cerrado' | 'abierto' | 'semi'; ev?: string; tick: { ok: number; rap: number; bloq: number; hiloLib: number } }
const POOL = 10;
const LLEGAN = 4;
const TIMEOUT = 2;
const REABRE = 5;

function escenarioCircuito(p: ParametrosCarga, R: Lector): Escenario {
  const cfg = { proteccion: 'ninguna' };
  const usuario: Evento[] = [];
  let frames: FCB[] = [];

  function simular(): void {
    const todos = [...(p.eventos ?? []), ...usuario].sort((a, b) => a.tick - b.tick);
    let bUp = true;
    let hilos: number[] = []; // segundo en que se liberan (Infinity = nunca, hasta que B vuelva)
    let ok = 0; let tmo = 0; let rap = 0; let bloq = 0;
    let estado: FCB['estado'] = 'cerrado';
    let fallos = 0; let reabre = 0;
    frames = [];
    for (let t = 0; t <= DURACION; t++) {
      let ev: string | undefined;
      const tick = { ok: 0, rap: 0, bloq: 0, hiloLib: 0 };
      for (const e of todos.filter((x) => x.tick === t)) {
        if (e.tipo === 'caer') { bUp = false; ev = 'caer'; }
        if (e.tipo === 'recuperar') {
          bUp = true; ev = 'recuperar';
          const n = hilos.filter((h) => h === Infinity).length;
          hilos = hilos.filter((h) => h !== Infinity);
          ok += n; tick.ok += n; tick.hiloLib += n;
        }
      }
      // hilos que vencen por timeout
      const vencen = hilos.filter((h) => h <= t).length;
      if (vencen) {
        hilos = hilos.filter((h) => h > t);
        tick.hiloLib += vencen;
        tmo += vencen;
        fallos += vencen;
        if (cfg.proteccion === 'corte' && estado === 'cerrado' && fallos >= 3) { estado = 'abierto'; reabre = t + REABRE; ev = ev ?? 'abre'; }
      }
      if (cfg.proteccion === 'corte' && estado === 'abierto' && t >= reabre) { estado = 'semi'; ev = ev ?? 'semi'; }
      for (let k = 0; k < LLEGAN; k++) {
        if (cfg.proteccion === 'corte' && estado === 'abierto') { rap++; tick.rap++; continue; }
        if (hilos.length >= POOL) { bloq++; tick.bloq++; continue; }
        if (bUp) {
          ok++; tick.ok++;
          if (estado === 'semi') { estado = 'cerrado'; fallos = 0; ev = ev ?? 'cierra'; }
          if (cfg.proteccion === 'corte') fallos = 0;
        } else if (cfg.proteccion === 'corte' && estado === 'semi') {
          estado = 'abierto'; reabre = t + REABRE; rap++; tick.rap++; ev = ev ?? 'reabre';
        } else {
          hilos.push(cfg.proteccion === 'ninguna' ? Infinity : t + TIMEOUT);
        }
      }
      frames.push({ bUp, hilos: hilos.length, ok, tmo, rap, bloq, estado, ev, tick });
    }
  }
  simular();

  return {
    total: () => frames.length,
    alto: (_W, est) => (est ? 340 : 290),
    limpiar() { usuario.length = 0; simular(); },
    evento(tipo, tick) { usuario.push({ tick, tipo }); simular(); },
    acciones: () => [{ etiqueta: R('acc_caer'), tipo: 'caer' }, { etiqueta: R('acc_recuperar'), tipo: 'recuperar' }],
    controles(cambio) {
      return [{
        tipo: 'opciones', id: 'proteccion', etiqueta: R('ctl_proteccion'),
        opciones: [{ id: 'ninguna', etiqueta: R('pr_ninguna') }, { id: 'timeout', etiqueta: R('pr_timeout') }, { id: 'corte', etiqueta: R('pr_corte') }],
        valor: cfg.proteccion,
        alCambiar(v) { cfg.proteccion = v; simular(); cambio(); },
      }];
    },
    texto(i) {
      const f = frames[Math.min(i, frames.length - 1)]!;
      const base = f.ev ? R(`cb_ev_${f.ev}`, { n: f.hilos }) + ' ' : '';
      if (f.hilos >= POOL && f.tick.bloq > 0) return base + R('cb_satura', { n: f.tick.bloq });
      if (!f.bUp) return base + R('cb_cae', { h: f.hilos, max: POOL });
      return base + R('cb_normal', { n: f.tick.ok });
    },
    dibujar({ g, W, H, R: Rr, flecha }, i) {
      const f = frames[Math.min(i, frames.length - 1)]!;
      const bw = Math.min(96, (W - 60) / 3);
      const xs = [8, (W - bw) / 2, W - bw - 8];
      const y = 18;
      const nombres = ['cb_cliente', 'cb_a', 'cb_b'];
      xs.forEach((x, k) => {
        const clase = k === 2 && !f.bUp ? 'forma n-error-forma' : k === 1 && f.hilos >= POOL ? 'forma n-error-forma' : `forma${k === 1 ? ' rol-acento' : ''}`;
        caja(g, x, y, bw, 40, clase, 8);
        texto(g, x + bw / 2, y + 20, Rr(nombres[k]!), 'd-sub d-cab');
      });
      linea(g, xs[0]! + bw, y + 20, xs[1]!, y + 20, 'd-enlace', { 'marker-end': `url(#${flecha})` });
      // interruptor entre A y B
      const x1 = xs[1]! + bw;
      const x2 = xs[2]!;
      const mid = (x1 + x2) / 2;
      if (f.estado === 'abierto') {
        linea(g, x1, y + 20, mid - 10, y + 20, 'd-enlace');
        linea(g, mid + 10, y + 20, x2, y + 20, 'd-enlace', { 'marker-end': `url(#${flecha})` });
        linea(g, mid - 10, y + 20, mid + 8, y + 6, 'd-enlace on', { 'stroke-width': 3 });
      } else {
        linea(g, x1, y + 20, x2, y + 20, `d-enlace${f.estado === 'semi' ? ' punteado' : ''}`, { 'marker-end': `url(#${flecha})` });
      }
      if (cfg.proteccion === 'corte') texto(g, mid, y + 52, Rr(`cb_est_${f.estado}`), 'd-sub d-cab');
      // hilos de A
      const yh = 96;
      texto(g, 8, yh - 6, Rr('cb_hilos', { n: f.hilos, max: POOL }), 'd-sub d-cab', 'start');
      const sw = Math.min(26, (W - 16) / POOL);
      for (let k = 0; k < POOL; k++) {
        caja(g, 8 + k * sw + 1, yh + 8, sw - 2, 24, `forma${k < f.hilos ? ' mq-on' : ' mq-dim'}`, 4);
      }
      const ls = envolver(Rr('cb_metricas', { ok: f.ok, tmo: f.tmo, rap: f.rap, bloq: f.bloq }), W - 16, 13);
      ls.forEach((l, k) => texto(g, 8, H - 12 - (ls.length - 1 - k) * 17, l, 'd-sub d-cab', 'start'));
    },
  };
}

/* ------------------------------------------------------------------- motor -- */

export function crearSimuladorDeCarga(contenedor: HTMLElement, p: ParametrosCarga): Visualizacion {
  const R = lector(p.rotulos);
  const esc = p.escenario === 'cache' ? escenarioCache(p, R) : p.escenario === 'circuito' ? escenarioCircuito(p, R) : escenarioBalanceo(p, R);
  let indice = 0;
  let mando: Mando;
  let reconstruyendo = false;

  const marco = crearMarco(contenedor, p, {
    altoPara: (a, est) => esc.alto(a, est),
    dibujar: () => dibujar(indice),
  });

  function dibujar(i: number): void {
    // Volver al segundo 0 es empezar de nuevo: los eventos del visitante se olvidan.
    if (i === 0 && indice !== 0 && !reconstruyendo) esc.limpiar();
    indice = i;
    if (!marco.W()) return;
    marco.alto(esc.alto(marco.W(), marco.estrecho()));
    marco.capa.replaceChildren();
    esc.dibujar({ g: marco.capa, W: marco.W(), H: marco.H(), est: marco.estrecho(), R, flecha: marco.flecha }, i);
  }

  const redibujar = (): void => {
    reconstruyendo = true;
    mando.ir(mando.indice());
    reconstruyendo = false;
  };

  mando = crearMando(contenedor, {
    total: () => esc.total(),
    ir: dibujar,
    texto: (i) => esc.texto(i),
    controles: esc.controles(redibujar),
    intervalo: 650,
    acciones: esc.acciones().map((a) => ({
      etiqueta: a.etiqueta,
      alPulsar() { esc.evento(a.tipo, mando.indice()); redibujar(); },
    })),
  });
  cerrarPieza(contenedor, p);

  return { destruir() { marco.destruir(); mando.destruir(); contenedor.replaceChildren(); } };
}

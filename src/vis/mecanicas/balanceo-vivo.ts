/**
 * Mecánica «balanceo-vivo»: la puerta única y las réplicas que se reparten el trabajo.
 *
 * Dos clientes piden cosas de coste distinto (`/users` es ligera, `/orders` pesada) a una puerta única que
 * las reparte entre hasta cinco servidores. Cada servidor aguanta una capacidad y despacha trabajo a ritmo
 * constante: su barra es lo que tiene pendiente. Lo que se ve es lo que el texto cuenta: el turno rotatorio
 * ignora el coste y deja a uno saturado mientras otro tiene sitio; mirar la carga lo evita; el reparto por
 * ruta (proxy inverso) manda cada cosa a quien sabe atenderla; una sesión guardada dentro de una réplica se
 * pierde al cambiar de servidor; el autoescalado añade y retira réplicas; y la puerta única es también un
 * punto único de fallo.
 *
 * El reloj solo corre cuando el usuario manda (o hay tráfico): durante el guion el trabajo se despacha con
 * la acción «pasar», para que Reproducir y el salto a un paso den siempre el mismo estado.
 * Lo común (guion = acciones, «Tu turno», medidores, viajes) vive en `motor.ts`.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, crearGuion, crearMedidores, crearMotor, destello, escalar, rotularBoton, tocable, type CajaDiseno, type Medidores, type Motor, type PasoGuion, type Punto,
} from '../motor';
import { cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

type Reparto = 'rr' | 'lc' | 'ruta';
type Sesion = 'servidor' | 'compartido';
type Ruta = 'u' | 'o';
type Estado = 'libre' | 'activo' | 'caido' | 'drenando';

export interface ParametrosBalanceoVivo extends ParamsBase {
  rotulos: Record<string, string>;
  /** Servidores al arrancar. */
  servidores: number;
  /** Unidades de trabajo que aguanta cada servidor. */
  capacidad: number;
  /** Unidades que despacha cada servidor por segundo. */
  despacho: number;
  /** Coste de una petición ligera (`/users`) y de una pesada (`/orders`). */
  coste_ligera: number;
  coste_pesada: number;
  /** Peticiones por segundo del tráfico automático al arrancar. */
  ritmo: number;
  max_puntos: number;
  guion: PasoGuion[];
  guion_ruta: PasoGuion[];
}

interface Srv { estado: Estado; pend: number }
interface FilaSrv {
  g: SVGGElement; caja: SVGRectElement; et: SVGTextElement; pista: SVGRectElement; barra: SVGRectElement;
  insig: SVGGElement; tag: SVGTextElement; libre: SVGTextElement;
}

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 320 };
const MAX = 5;

export function crearBalanceoVivo(contenedor: HTMLElement, p: ParametrosBalanceoVivo): Visualizacion {
  const CAP = p.capacidad;
  const rotulo = lector(p.rotulos);
  /** `{cap}` capacidad, `{d}` despacho, `{l}` y `{h}` coste de la petición ligera y de la pesada: valen en cualquier rótulo. */
  const R = (clave: string, vars: Record<string, string | number> = {}): string => rotulo(clave, { cap: CAP, d: p.despacho, l: p.coste_ligera, h: p.coste_pesada, ...vars });
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars: Record<string, string | number> = {}): void => mando?.narrar(R(clave, vars));

  let reparto: Reparto = 'rr';
  let sesionModo: Sesion = 'servidor';
  let auto: 'manual' | 'auto' = 'manual';
  let ritmo = p.ritmo;
  const coste = (r: Ruta): number => (r === 'u' ? p.coste_ligera : p.coste_pesada);
  /** En el reparto por ruta, cada servidor sabe atender una sola ruta: pares `/users`, impares `/orders`. */
  const rolDe = (i: number): Ruta => (i % 2 === 0 ? 'u' : 'o');

  const nuevo = () => ({
    srv: Array.from({ length: MAX }, (_, i): Srv => ({ estado: i < p.servidores ? 'activo' : 'libre', pend: 0 })),
    punteros: { t: -1, u: -1, o: -1 },
    ana: null as null | { en: number | 'c' },
    lbCaido: false,
    acept: 0, rech: 0, perd: 0,
    alto: 0, bajo: 0,
    invitar: true, auto: false,
  });
  let S = nuevo();

  /* --------------------------------------------------------------- marco -- */

  let capaFondo: SVGGElement;
  let capaFija: SVGGElement;
  let capaAnim: SVGGElement;
  let G: ReturnType<typeof geometria>;
  let filas: FilaSrv[] = [];
  let rLb: SVGRectElement;
  let tLb: SVGTextElement;
  let tLbEstado: SVGTextElement;
  let gLb: SVGGElement;
  let gAlmacen: SVGGElement;
  let insigAlmacen: SVGGElement;
  const lineasSrv: SVGLineElement[] = [];
  let vivos = 0;

  const marco = crearMarco(contenedor, p, { altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA), dibujar });
  const medidores: Medidores = crearMedidores(contenedor, [
    { id: 'acept', etiqueta: R('lb_m_acept') },
    { id: 'rech', etiqueta: R('lb_m_rech') },
    { id: 'perd', etiqueta: R('lb_m_perd') },
    { id: 'carga', etiqueta: R('lb_m_carga'), barra: true },
  ]);

  function geometria(estrecho: boolean) {
    if (!estrecho) {
      const yc = (k: number): number => 58 + k * 48;
      const lb = { x: 216, y: 62, w: 128, h: 184 };
      return {
        estrecho, yc,
        tile: { u: { x: 24, y: 82, w: 100, h: 48 }, o: { x: 24, y: 178, w: 100, h: 48 } },
        lb,
        srv: (k: number) => ({ x: 404, y: yc(k) - 19, w: 204, h: 38 }),
        almacen: { x: 628, y: 100, w: 66, h: 108 },
        P: {
          tile: (r: Ruta): Punto => ({ x: 124, y: r === 'u' ? 106 : 202 }),
          lbIn: { x: 216, y: 154 }, lbOut: { x: 344, y: 154 },
          srvIn: (k: number): Punto => ({ x: 404, y: yc(k) }),
        },
        lbTit: { x: 280, y: 84 },
        lbEstado: { x: 280, y: 222 },
        // Dentro de un servidor: etiqueta, insignia de la sesión, barra de trabajo pendiente y la ruta que atiende.
        dentro: { et: 12, insig: 52, barra: 70, barraW: 68, tag: 194 },
        almTit: { x: 661, y: 120 }, almInsig: { x: 661, y: 168 },
      };
    }
    const yc = (k: number): number => 52 + k * 46;
    const lb = { x: 106, y: 60, w: 56, h: 168 };
    return {
      estrecho, yc,
      tile: { u: { x: 4, y: 74, w: 78, h: 52 }, o: { x: 4, y: 162, w: 78, h: 52 } },
      lb,
      srv: (k: number) => ({ x: 188, y: yc(k) - 18, w: 168, h: 36 }),
      almacen: { x: 188, y: 268, w: 168, h: 44 },
      P: {
        tile: (r: Ruta): Punto => ({ x: 82, y: r === 'u' ? 100 : 188 }),
        lbIn: { x: 106, y: 144 }, lbOut: { x: 162, y: 144 },
        srvIn: (k: number): Punto => ({ x: 188, y: yc(k) }),
      },
      lbTit: { x: 134, y: 24 },
      lbEstado: { x: 134, y: 144 },
      dentro: { et: 10, insig: 46, barra: 62, barraW: 38, tag: 162 },
      almTit: { x: 230, y: 290 }, almInsig: { x: 328, y: 290 },
    };
  }

  const insignia = (g: SVGElement, cx: number, cy: number, r: number): SVGGElement => {
    const ig = nodo('g');
    ig.append(nodo('circle', { cx, cy, r, class: 'm-insignia' }));
    texto(ig, cx, cy + 1, R('lb_ana_ini'), 'm-txt m-sobre m-mono');
    g.append(ig);
    return ig;
  };

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    G = geometria(e.estrecho);
    capaFondo = nodo('g');
    capaFija = nodo('g');
    capaAnim = nodo('g', { 'pointer-events': 'none' });
    e.g.append(capaFondo, capaFija, capaAnim);
    vivos = 0;

    // Caminos: de cada cliente a la puerta, y de la puerta a cada hueco de servidor.
    for (const r of ['u', 'o'] as Ruta[]) {
      const a = G.P.tile(r);
      capaFondo.append(nodo('line', { x1: a.x, y1: a.y, x2: G.P.lbIn.x, y2: G.P.lbIn.y, class: 'm-linea m-fino' }));
    }
    lineasSrv.length = 0;
    for (let k = 0; k < MAX; k++) {
      const l = nodo('line', { x1: G.P.lbOut.x, y1: G.P.lbOut.y, x2: G.P.srvIn(k).x, y2: G.P.srvIn(k).y, class: 'm-linea m-fino' });
      capaFondo.append(l);
      lineasSrv.push(l);
    }

    // Los clientes: cada uno pide una ruta, y la ruta decide el coste. Se tocan para pedir.
    (['u', 'o'] as Ruta[]).forEach((r, n) => {
      const t = G.tile[r];
      const g = nodo('g');
      if (n === 0 && S.invitar) g.append(nodo('rect', { x: t.x - 6, y: t.y - 6, width: t.w + 12, height: t.h + 12, rx: 12, class: 'm-latir' }));
      g.append(nodo('rect', { x: t.x, y: t.y, width: t.w, height: t.h, rx: 8, class: r === 'u' ? 'm-forma m-tinte m-ac' : 'm-forma' }));
      g.append(nodo('rect', { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 10, class: 'm-foco' }));
      texto(g, t.x + t.w / 2, t.y + t.h / 2 - 10, R(`lb_r_${r}`), 'm-txt m-neg m-mono');
      texto(g, t.x + t.w / 2, t.y + t.h / 2 + 13, R(`lb_peso_${r}`), 'm-txt m-sec');
      tocable(g, R(`lb_aria_${r}`), () => guion.tocar(() => enviar(r)));
      capaFija.append(g);
    });

    // La puerta única: se toca para tumbarla (es un punto único de fallo).
    gLb = nodo('g');
    rLb = nodo('rect', { x: G.lb.x, y: G.lb.y, width: G.lb.w, height: G.lb.h, rx: 10, class: 'm-forma' });
    gLb.append(rLb, nodo('rect', { x: G.lb.x - 3, y: G.lb.y - 3, width: G.lb.w + 6, height: G.lb.h + 6, rx: 12, class: 'm-foco' }));
    tLb = texto(gLb, G.lbTit.x, G.lbTit.y, '', 'm-txt m-neg');
    tLbEstado = texto(gLb, G.lbEstado.x, G.lbEstado.y, '', 'm-txt m-sec');
    tocable(gLb, '', () => guion.tocar(() => alternarLb()));
    capaFija.append(gLb);

    // El almacén de sesiones compartido: solo existe cuando el estado no vive en las réplicas.
    const al = G.almacen;
    gAlmacen = nodo('g');
    gAlmacen.append(nodo('rect', { x: al.x, y: al.y, width: al.w, height: al.h, rx: 10, class: 'm-forma m-fino' }));
    texto(gAlmacen, G.almTit.x, G.almTit.y, R('lb_almacen'), 'm-txt m-sec', G.estrecho ? 'middle' : 'middle');
    insigAlmacen = insignia(gAlmacen, G.almInsig.x, G.almInsig.y, 10);
    capaFija.append(gAlmacen);

    // Los cinco huecos de servidor.
    filas = [];
    for (let k = 0; k < MAX; k++) {
      const s = G.srv(k);
      const d = G.dentro;
      const g = nodo('g');
      const caja = nodo('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 8, class: 'm-forma' });
      g.append(caja, nodo('rect', { x: s.x - 3, y: s.y - 3, width: s.w + 6, height: s.h + 6, rx: 10, class: 'm-foco' }));
      const et = texto(g, s.x + d.et, s.y + s.h / 2 + 1, `S${k + 1}`, 'm-txt m-neg m-mono', 'start');
      const insig = insignia(g, s.x + d.insig, s.y + s.h / 2, G.estrecho ? 9 : 10);
      const pista = nodo('rect', { x: s.x + d.barra, y: s.y + s.h / 2 - 4, width: d.barraW, height: 8, rx: 4, class: 'm-forma m-fino' });
      const barra = nodo('rect', { x: s.x + d.barra, y: s.y + s.h / 2 - 4, width: 0, height: 8, rx: 4, class: 'm-barra' });
      g.append(pista, barra);
      const tag = texto(g, s.x + d.tag, s.y + s.h / 2 + 1, '', 'm-txt m-sec', 'end');
      const libre = texto(g, s.x + s.w / 2, s.y + s.h / 2 + 1, R('lb_hueco'), 'm-txt m-sec');
      tocable(g, '', () => guion.tocar(() => tocarServidor(k)));
      capaFija.append(g);
      filas.push({ g, caja, et, pista, barra, insig, tag, libre });
    }
    refrescar();
  }

  /* --------------------------------------------------------- estado → dibujo -- */

  const activos = (): number[] => S.srv.flatMap((s, i) => (s.estado === 'activo' ? [i] : []));
  const cargaMedia = (): number => {
    const a = activos();
    return a.length ? a.reduce((t, i) => t + S.srv[i]!.pend, 0) / (a.length * CAP) : 0;
  };

  /** Candidatos que pueden atender `r`: activos y, con reparto por ruta, los que sirven esa ruta. */
  function candidatos(r: Ruta): number[] {
    return activos().filter((i) => reparto !== 'ruta' || rolDe(i) === r);
  }
  /** Quién recibiría ahora la siguiente petición (solo se marca con turno rotatorio y menos carga). */
  function elegir(r: Ruta, avanzar: boolean): number {
    const c = candidatos(r);
    if (!c.length) return -1;
    if (reparto === 'lc') return c.reduce((m, i) => (S.srv[i]!.pend < S.srv[m]!.pend ? i : m), c[0]!);
    const clave = reparto === 'ruta' ? r : 't';
    const ultimo = S.punteros[clave];
    const elegido = c.find((i) => i > ultimo) ?? c[0]!;
    if (avanzar) S.punteros[clave] = elegido;
    return elegido;
  }

  function refrescar(): void {
    const siguiente = reparto === 'ruta' || S.lbCaido ? -1 : elegir('u', false);
    S.srv.forEach((s, k) => {
      const f = filas[k];
      if (!f) return;
      const lleno = s.estado === 'activo' && s.pend + 1 > CAP;
      const libre = s.estado === 'libre';
      const caido = s.estado === 'caido';
      const clase = libre ? 'm-forma m-fino m-disc m-hueco'
        : caido ? 'm-forma m-senal m-disc m-hueco'
        : lleno ? 'm-forma m-senal'
        : k === siguiente ? 'm-forma m-tinte m-ac'
        : 'm-forma';
      f.caja.setAttribute('class', clase);
      const vivo = !libre && !caido;
      f.libre.textContent = libre ? R('lb_hueco') : '';
      f.et.style.display = libre ? 'none' : '';
      f.pista.style.display = vivo ? '' : 'none';
      f.barra.style.display = vivo ? '' : 'none';
      f.barra.setAttribute('width', String(G.dentro.barraW * Math.min(1, s.pend / CAP)));
      f.insig.style.display = S.ana?.en === k && vivo ? '' : 'none';
      f.tag.textContent = caido ? R('lb_caido') : s.estado === 'drenando' ? R('lb_retira') : reparto === 'ruta' && vivo ? R(`lb_r_${rolDe(k)}`) : '';
      f.g.setAttribute('aria-label', R(libre ? 'lb_aria_hueco' : caido ? 'lb_aria_srv_caido' : 'lb_aria_srv', { s: k + 1 }));
      lineasSrv[k]?.setAttribute('class', libre ? 'm-linea m-fino m-oculta' : caido ? 'm-linea m-fino m-disc' : 'm-linea m-fino');
    });
    tLb.textContent = R(reparto === 'ruta' ? 'lb_proxy' : 'lb_balanceador');
    tLbEstado.textContent = S.lbCaido ? R('lb_caido') : G.estrecho ? '' : R(`lb_pol_${reparto}`);
    rLb.setAttribute('class', S.lbCaido ? 'm-forma m-senal m-disc' : 'm-forma m-tinte m-ac');
    gLb.setAttribute('aria-label', R(S.lbCaido ? 'lb_aria_lb_caido' : 'lb_aria_lb'));
    gAlmacen.style.display = sesionModo === 'compartido' ? '' : 'none';
    insigAlmacen.style.display = S.ana?.en === 'c' ? '' : 'none';

    medidores.poner('acept', String(S.acept));
    medidores.poner('rech', String(S.rech), undefined, S.rech > 0);
    medidores.poner('perd', String(S.perd), undefined, S.perd > 0);
    const c = cargaMedia();
    medidores.poner('carga', `${Math.round(c * 100)} %`, c, c > 0.85);
  }

  /* ------------------------------------------------------------- el tiempo -- */

  /** Despacha trabajo durante `ms`, en pasos de 100 ms para que un salto largo dé lo mismo que verlo pasar. */
  function pasar(ms: number): void {
    let resto = ms;
    while (resto > 0) {
      const dt = Math.min(100, resto);
      resto -= dt;
      S.srv.forEach((s) => {
        if (s.estado !== 'activo' && s.estado !== 'drenando') return;
        s.pend = Math.max(0, s.pend - (p.despacho * dt) / 1000);
        if (s.estado === 'drenando' && s.pend <= 0) s.estado = 'libre';
      });
      if (auto === 'auto') autoescalar(dt);
    }
  }
  const reloj = window.setInterval(() => {
    if (!mando?.enManual() || !G) return;
    pasar(100);
    refrescar();
  }, 100);

  /** El autoescalado: umbral alto sostenido añade una réplica, umbral bajo sostenido retira una. */
  function autoescalar(dt: number): void {
    const c = cargaMedia();
    const a = activos().length;
    S.alto = c > 0.7 || a === 0 ? S.alto + dt : 0;
    S.bajo = c < 0.15 && a > 1 ? S.bajo + dt : 0;
    if (S.alto >= 1500 && a < MAX) {
      S.alto = 0;
      const i = anadir();
      if (i >= 0) narrar('lb_auto_mas', { s: i + 1, c: Math.round(c * 100) });
    } else if (S.bajo >= 4000) {
      S.bajo = 0;
      const i = quitar();
      if (i >= 0) narrar('lb_auto_menos', { s: i + 1 });
    }
  }

  async function esperar(ms: number): Promise<void> {
    let hecho = 0;
    await motor.tween(900, (t) => {
      const total = ms * t;
      pasar(total - hecho);
      hecho = total;
      refrescar();
    });
  }

  /* ----------------------------------------------------------------- viajes -- */

  function punto(r: Ruta): SVGGElement {
    const g = nodo('g');
    g.append(nodo('circle', { r: r === 'u' ? 5.5 : 9, class: r === 'u' ? 'm-punto' : 'm-punto m-neutro' }));
    capaAnim.append(g);
    vivos++;
    return g;
  }
  const quitarPunto = (g: SVGGElement): void => { g.remove(); vivos = Math.max(0, vivos - 1); };
  const escalaDe = (): number => marco.W() / (G.estrecho ? ESTRECHA.ancho : ANCHA.ancho);
  const viaja = (g: SVGGElement, pts: Punto[], velocidad = 0.55): Promise<void> => motor.viajar(g, pts, velocidad / escalaDe());
  const senal = (g: SVGGElement): void => g.firstElementChild?.setAttribute('class', 'm-punto m-senal');

  /* ------------------------------------------------------------ operaciones -- */

  /** Lo que pasa con la sesión de Ana cuando su petición llega a `i`: devuelve el texto que se añade a la narración. */
  function conSesion(i: number): string {
    if (sesionModo === 'compartido') {
      if (S.ana) return '';
      S.ana = { en: 'c' };
      return R('lb_ses_nueva_c');
    }
    if (!S.ana) { S.ana = { en: i }; return R('lb_ses_nueva', { s: i + 1 }); }
    if (S.ana.en === i) return '';
    const o = S.ana.en;
    S.perd++;
    S.ana = { en: i };
    return R('lb_ses_perdida', { s: i + 1, o: typeof o === 'number' ? o + 1 : 0 });
  }

  async function enviar(r: Ruta, silencio = false): Promise<void> {
    S.invitar = false;
    capaFija.querySelectorAll('.m-latir').forEach((x) => x.remove());
    const d = punto(r);
    try {
      await viaja(d, [G.P.tile(r), G.P.lbIn]);

      const rechazar = async (clave: string, vars: Record<string, string | number>, desde: Punto[]): Promise<void> => {
        senal(d);
        S.rech++;
        refrescar();
        if (!silencio) narrar(clave, vars);
        await viaja(d, desde, 0.9);
      };

      if (S.lbCaido) {
        destello(rLb, 'm-agitar');
        await rechazar('lb_rech_lb', {}, [G.P.lbIn, G.P.tile(r)]);
        return;
      }
      const i = elegir(r, true);
      if (i < 0) {
        await rechazar(reparto === 'ruta' && activos().length ? 'lb_rech_ruta' : 'lb_rech_sin', { r: R(`lb_r_${r}`) }, [G.P.lbIn, G.P.tile(r)]);
        return;
      }
      await viaja(d, [G.P.lbIn, G.P.lbOut, G.P.srvIn(i)]);
      const s = S.srv[i]!;
      if (s.estado === 'caido' || s.estado === 'libre') {
        await rechazar('lb_rech_cayo', { s: i + 1 }, [G.P.srvIn(i), G.P.lbOut, G.P.lbIn, G.P.tile(r)]);
        return;
      }
      if (s.pend + coste(r) > CAP) {
        const otros = activos().some((j) => j !== i && S.srv[j]!.pend + coste(r) <= CAP);
        destello(filas[i]!.caja, 'm-agitar');
        await rechazar(otros ? (reparto === 'ruta' ? 'lb_rech_lleno_ruta' : 'lb_rech_lleno') : 'lb_rech_todos', { s: i + 1, p: Math.round(s.pend), r: R(`lb_r_${r}`) }, [G.P.srvIn(i), G.P.lbOut, G.P.lbIn, G.P.tile(r)]);
        return;
      }
      s.pend += coste(r);
      S.acept++;
      const extra = r === 'u' ? conSesion(i) : '';
      destello(filas[i]!.caja, 'm-rebote');
      refrescar();
      if (!silencio) narrar('lb_acepta', { r: R(`lb_r_${r}`), c: coste(r), s: i + 1, p: Math.round(s.pend), x: extra });
    } finally {
      quitarPunto(d);
    }
  }

  function anadir(): number {
    const i = S.srv.findIndex((s) => s.estado === 'libre');
    if (i < 0) return -1;
    S.srv[i] = { estado: 'activo', pend: 0 };
    refrescar();
    return i;
  }

  /** Retira la última réplica activa: deja de recibir y se va cuando acaba lo que tenía. */
  function quitar(): number {
    const a = activos();
    if (!a.length) return -1;
    const i = a[a.length - 1]!;
    const s = S.srv[i]!;
    s.estado = s.pend > 0 ? 'drenando' : 'libre';
    refrescar();
    return i;
  }

  function tirar(k: number): void {
    const s = S.srv[k]!;
    if (s.estado !== 'activo' && s.estado !== 'drenando') return;
    const n = Math.ceil(s.pend);
    s.estado = 'caido';
    s.pend = 0;
    let ses = '';
    if (S.ana?.en === k) { S.ana = null; S.perd++; ses = R('lb_tira_ses'); }
    destello(filas[k]!.caja, 'm-agitar');
    refrescar();
    narrar('lb_tira', { s: k + 1, n, k: activos().length, x: ses });
  }

  function levantar(k: number): void {
    S.srv[k] = { estado: 'activo', pend: 0 };
    refrescar();
    narrar('lb_levanta', { s: k + 1, k: activos().length });
  }

  function tocarServidor(k: number): void {
    const e = S.srv[k]!.estado;
    if (e === 'libre') { anadir(); narrar('lb_mas', { s: k + 1, k: activos().length }); }
    else if (e === 'caido') levantar(k);
    else tirar(k);
  }

  /** Tira el servidor con más trabajo pendiente: la caída que más se nota. */
  function tirarElMasCargado(): void {
    const a = activos();
    if (!a.length) { narrar('lb_sin'); return; }
    tirar(a.reduce((m, i) => (S.srv[i]!.pend > S.srv[m]!.pend ? i : m), a[0]!));
  }

  function alternarLb(): void {
    S.lbCaido = !S.lbCaido;
    destello(rLb, 'm-agitar');
    refrescar();
    narrar(S.lbCaido ? 'lb_ev_lb_cae' : 'lb_ev_lb_vuelve');
  }

  /* -------------------------------------------------------------- el tráfico -- */

  let temporizador = 0;
  let ultimoResumen = 0;

  function trafico(on: boolean): void {
    S.auto = on;
    const b = mando?.boton('trafico');
    b?.setAttribute('aria-pressed', String(on));
    rotularBoton(b, R(on ? 'lb_btn_parar' : 'lb_btn_trafico'), on ? 'pausa' : 'play');
    clearInterval(temporizador);
    if (!on) return;
    ultimoResumen = Date.now();
    temporizador = window.setInterval(() => {
      // Con demasiados puntos vivos se espera: el DOM no puede crecer sin límite.
      if (vivos < p.max_puntos) { const r: Ruta = Math.random() < 0.6 ? 'u' : 'o'; void motor.ejecutar(() => enviar(r, true)); }
      if (Date.now() - ultimoResumen > 3000) {
        narrar('lb_trafico', { r: ritmo, a: S.acept, e: S.rech, p: S.perd, c: Math.round(cargaMedia() * 100), k: activos().length });
        ultimoResumen = Date.now();
      }
    }, 1000 / ritmo);
  }

  /* -------------------------------------------------------- reinicio, guion, mando -- */

  function reiniciar(): void {
    trafico(false);
    S = nuevo();
    if (marco.W()) { marco.capa.replaceChildren(); dibujar(); }
  }

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: () => (reparto === 'ruta' ? p.guion_ruta : p.guion),
    mando: () => mando,
    acciones: {
      intro: async () => { narrar(reparto === 'ruta' ? 'lb_intro_ruta' : reparto === 'lc' ? 'lb_intro_lc' : 'lb_intro_rr', { k: activos().length }); },
      enviar: async (r) => enviar(r === 'o' ? 'o' : 'u'),
      caer: async (k) => { tirar(Number(k) - 1); },
      anadir: async () => { const i = anadir(); narrar(i < 0 ? 'lb_lleno' : 'lb_mas', { s: i + 1, k: activos().length }); },
      pasar: async (s) => { narrar('lb_pasa', { s: Number(s) }); await esperar(Number(s) * 1000); narrar('lb_pasado', { s: Number(s), c: Math.round(cargaMedia() * 100) }); },
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'reparto', etiqueta: R('lb_ctl_reparto'), valor: reparto, envolver: true,
      opciones: [{ id: 'rr', etiqueta: R('lb_rep_rr') }, { id: 'lc', etiqueta: R('lb_rep_lc') }, { id: 'ruta', etiqueta: R('lb_rep_ruta') }],
      alCambiar(v) { reparto = v as Reparto; },
    },
    {
      tipo: 'opciones', id: 'sesion', etiqueta: R('lb_ctl_sesion'), valor: sesionModo, reinicia: false, envolver: true,
      opciones: [{ id: 'servidor', etiqueta: R('lb_ses_servidor') }, { id: 'compartido', etiqueta: R('lb_ses_compartido') }],
      alCambiar(v) {
        sesionModo = v as Sesion;
        S.ana = null;
        refrescar();
        narrar(sesionModo === 'compartido' ? 'lb_ev_compartido' : 'lb_ev_servidor');
      },
    },
    {
      tipo: 'opciones', id: 'auto', etiqueta: R('lb_ctl_auto'), valor: auto, reinicia: false,
      opciones: [{ id: 'manual', etiqueta: R('lb_auto_manual') }, { id: 'auto', etiqueta: R('lb_auto_auto') }],
      alCambiar(v) {
        auto = v as 'manual' | 'auto';
        S.alto = 0; S.bajo = 0;
        narrar(auto === 'auto' ? 'lb_ev_auto' : 'lb_ev_manual');
      },
    },
    {
      tipo: 'deslizador', id: 'ritmo', etiqueta: R('lb_ctl_ritmo'), min: 1, max: 8, paso: 1, valor: ritmo,
      formato: (v) => R('lb_fmt_ritmo', { n: v }),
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
      { id: 'trafico', etiqueta: R('lb_btn_trafico'), icono: 'play', alPulsar: () => guion.tocar(() => trafico(!S.auto), { turno: false }) },
      { id: 'mas', etiqueta: R('lb_btn_mas'), icono: 'sumar', alPulsar: () => guion.tocar(() => { const i = anadir(); narrar(i < 0 ? 'lb_lleno' : 'lb_mas', { s: i + 1, k: activos().length }); }) },
      { id: 'quitar', etiqueta: R('lb_btn_quitar'), icono: 'menos', alPulsar: () => guion.tocar(() => { const i = quitar(); narrar(i < 0 ? 'lb_sin' : 'lb_quita', { s: i + 1 }); }) },
      { id: 'tirar', etiqueta: R('lb_btn_tirar'), icono: 'salir', alPulsar: () => guion.tocar(() => tirarElMasCargado()) },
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

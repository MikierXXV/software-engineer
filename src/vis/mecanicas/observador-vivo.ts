/**
 * Mecánica «observador-vivo»: un canal y sus oyentes, con el fantasma de la baja olvidada.
 *
 * Es una pieza única y no una mecánica general, a propósito: el mensaje del Observer es que el canal
 * sigue avisando a quien ya no está, y eso solo se ve si hay un canal, una lista y alguien que se va
 * sin avisar. El usuario provoca todo tocando: el canal publica, un suscriptor se va, un hueco apunta a
 * alguien nuevo. El guion es la misma lista de acciones, y tocar algo lo pausa («Tu turno»).
 *
 * Todo lo que se lee sale de `parametros.rotulos`; el guion, los nombres y los títulos, de la ficha.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { nodo, type Visualizacion } from '../lenguaje';
import {
  altoDiseno, crearGuion, crearMotor, escalar, insignia, onda, tocable, type CajaDiseno, type Motor, type PasoGuion, type Punto,
} from '../motor';
import { ancho, cerrarPieza, crearMarco, lector, texto, type ParamsBase } from './marco';

export interface ParametrosObservador extends ParamsBase {
  rotulos: Record<string, string>;
  /** Quién puede estar en la lista, por orden de llegada. Las primeras `suscritos` ranuras arrancan ocupadas. */
  nombres: string[];
  suscritos: number;
  /** Los vídeos que va publicando el canal. */
  titulos: string[];
  guion: PasoGuion[];
}

type Estado = 'on' | 'baja' | 'fant';
interface Suscriptor { n: string; e: Estado; visto: string | null; sin: number; ord: number; esperando: boolean }
type Modo = 'pull' | 'push';
type Habito = 'baja' | 'olvida';

const ANCHA: CajaDiseno = { ancho: 700, alto: 300 };
const ESTRECHA: CajaDiseno = { ancho: 360, alto: 360 };
const RANURAS = 5;

export function crearObservadorVivo(contenedor: HTMLElement, p: ParametrosObservador): Visualizacion {
  const R = lector(p.rotulos);
  const motor: Motor = crearMotor();
  let mando: Mando | undefined;
  const narrar = (clave: string, vars?: Record<string, string | number>): void => mando?.narrar(R(clave, vars));

  let modo: Modo = 'pull';
  let habito: Habito = 'baja';
  const inicial = () => ({
    ultimo: null as string | null,
    publicados: 0,
    publicando: false,
    invitar: true,
    ranuras: Array.from({ length: RANURAS }, (_, i): Suscriptor | null => (i < p.suscritos ? nuevoSuscriptor(p.nombres[i]!) : null)),
  });
  const nuevoSuscriptor = (n: string): Suscriptor => ({ n, e: 'on', visto: null, sin: 0, ord: 0, esperando: false });
  let S = inicial();

  /* ---------------------------------------------------------- marco y dibujo -- */

  let capaFija: SVGGElement;
  let capaAnim: SVGGElement;
  let escala = 1;
  let G: ReturnType<typeof geometria>;
  let caminos: SVGPathElement[] = [];

  const marco = crearMarco(contenedor, p, {
    altoPara: (W) => altoDiseno(W, ANCHA, ESTRECHA),
    dibujar,
  });

  function geometria(estrecho: boolean) {
    if (!estrecho) {
      const canal = { x: 120, y: 118, r: 40 };
      return {
        canal,
        txt: { x: canal.x, y: 186 },
        ancho: true,
        tarjeta: (i: number) => ({ x: 440, y: 30 + i * 50, w: 240, h: 40 }),
        enlace: (t: { x: number; y: number; h: number }) => {
          const yc = t.y + t.h / 2;
          return `M${canal.x + canal.r},${canal.y} C${canal.x + canal.r + 140},${canal.y} ${t.x - 140},${yc} ${t.x},${yc}`;
        },
      };
    }
    const canal = { x: 48, y: 50, r: 26 };
    return {
      canal,
      txt: { x: 96, y: 26 },
      ancho: false,
      tarjeta: (i: number) => ({ x: 44, y: 118 + i * 48, w: 296, h: 38 }),
      enlace: (t: { x: number; y: number; h: number }) => {
        const yc = t.y + t.h / 2;
        return `M${canal.x},${canal.y + canal.r} C${canal.x},${canal.y + canal.r + 22} 20,${canal.y + canal.r + 4} 20,${canal.y + canal.r + 34} L20,${yc - 9} Q20,${yc} 29,${yc} L${t.x},${yc}`;
      },
    };
  }

  function dibujar(): void {
    const e = escalar(marco.capa, marco.W(), ANCHA, ESTRECHA);
    escala = e.s;
    G = geometria(e.estrecho);
    capaFija = nodo('g');
    capaAnim = nodo('g', { 'pointer-events': 'none' });
    e.g.append(capaFija, capaAnim);
    pintar();
  }

  const aria = (s: Suscriptor): string => R(`ob_aria_${s.e}`, { n: s.n });

  function pintar(): void {
    const foco = (document.activeElement as HTMLElement | null)?.closest<SVGElement>('[data-id]')?.dataset.id;
    capaFija.replaceChildren();
    caminos = [];
    const c = G.canal;
    const enLista = S.ranuras.filter((r) => r && (r.e === 'on' || r.e === 'fant')).length;
    const presentes = S.ranuras.filter((r) => r && r.e === 'on').length;

    // Los enlaces van debajo de todo.
    S.ranuras.forEach((r, i) => {
      const d = G.enlace(G.tarjeta(i));
      const trazo = nodo('path', { d, class: `m-linea${r?.e === 'fant' ? ' m-disc' : ''}${!r || r.e === 'baja' ? ' m-oculta' : ''}` });
      capaFija.append(trazo);
      const guia = nodo('path', { d, fill: 'none', stroke: 'none' });
      capaFija.append(guia);
      caminos[i] = guia;
    });

    // El canal.
    const gc = nodo('g', { 'data-id': 'canal' });
    if (S.invitar) gc.append(nodo('circle', { cx: c.x, cy: c.y, r: c.r + 12, class: 'm-latir' }));
    gc.append(nodo('circle', { cx: c.x, cy: c.y, r: c.r, class: 'm-forma m-tinte m-ac m-enfasis' }));
    gc.append(nodo('circle', { cx: c.x, cy: c.y, r: c.r + 5, class: 'm-foco' }));
    const k = c.r * 0.38;
    gc.append(nodo('path', { d: `M${c.x - k * 0.7},${c.y - k} L${c.x + k * 1.1},${c.y} L${c.x - k * 0.7},${c.y + k} Z`, class: 'm-sol' }));
    tocable(gc, R('ob_aria_canal'), () => guion.tocar(publicar));
    capaFija.append(gc);

    // Lo que dice el canal de sí mismo.
    const t = G.txt;
    const ultimo = S.ultimo ?? R('ob_ultimo_nada');
    const lista = enLista !== presentes ? R('ob_en_lista_pres', { n: enLista, p: presentes }) : R('ob_en_lista', { n: enLista });
    const clase = enLista !== presentes ? 'm-txt m-ac' : 'm-txt m-sec';
    if (G.ancho) {
      texto(capaFija, t.x, t.y, R('ob_canal'), 'm-txt m-neg');
      texto(capaFija, t.x, t.y + 26, R('ob_ultimo', { t: ultimo }), 'm-txt m-sec');
      texto(capaFija, t.x, t.y + 52, R('ob_lineas'), 'm-txt m-sec');
      texto(capaFija, t.x, t.y + 78, lista, clase);
    } else {
      texto(capaFija, t.x, t.y, `${R('ob_canal')} · ${R('ob_ultimo', { t: ultimo })}`, 'm-txt m-neg', 'start');
      texto(capaFija, t.x, t.y + 25, lista, clase, 'start');
      texto(capaFija, t.x, t.y + 50, R('ob_lineas'), 'm-txt m-sec', 'start');
    }

    // Las tarjetas de los suscriptores.
    S.ranuras.forEach((r, i) => {
      const tj = G.tarjeta(i);
      const g = nodo('g', { 'data-id': `r${i}` });
      if (!r) {
        g.append(nodo('rect', { x: tj.x, y: tj.y, width: tj.w, height: tj.h, rx: 10, class: 'm-forma m-hueco m-fino m-disc' }));
        g.append(nodo('rect', { x: tj.x - 3, y: tj.y - 3, width: tj.w + 6, height: tj.h + 6, rx: 12, class: 'm-foco' }));
        texto(g, tj.x + tj.w / 2, tj.y + tj.h / 2, R('ob_hueco'), 'm-txt m-sec');
        tocable(g, R('ob_aria_hueco'), () => guion.tocar(() => apuntar(i)));
        capaFija.append(g);
        return;
      }
      const vivo = r.e === 'on';
      g.append(nodo('rect', { x: tj.x, y: tj.y, width: tj.w, height: tj.h, rx: 10, class: `m-forma${vivo ? ' m-ac' : ' m-disc m-atenua'}` }));
      g.append(nodo('rect', { x: tj.x - 3, y: tj.y - 3, width: tj.w + 6, height: tj.h + 6, rx: 12, class: 'm-foco' }));
      const ax = tj.x + 24;
      const ay = tj.y + tj.h / 2;
      g.append(nodo('circle', { cx: ax, cy: ay, r: 13, class: vivo ? 'm-forma m-tinte m-ac' : 'm-forma m-hueco m-disc m-atenua' }));
      texto(g, ax, ay + 1, r.n[0]!, 'm-txt m-neg');
      texto(g, tj.x + 48, ay, r.n, 'm-txt m-neg', 'start');
      let estado = R('ob_estado_sin_ver');
      let cl = 'm-txt m-sec';
      if (r.e === 'baja') estado = R('ob_estado_baja');
      else if (r.e === 'fant') { estado = R('ob_estado_fant', { n: r.sin }); cl = 'm-txt m-neg'; }
      else if (r.visto) { estado = r.visto; cl = 'm-txt m-ac'; }
      if (r.esperando) { estado = R('ob_estado_pregunta'); cl = 'm-txt m-sec'; }
      texto(g, tj.x + tj.w - 12, ay, estado, cl, 'end');
      if (r.ord && r.e !== 'baja') insignia(g, tj.x - 2, tj.y + 2, r.ord);
      tocable(g, aria(r), () => guion.tocar(() => tocar(i)));
      capaFija.append(g);
    });

    if (foco) capaFija.querySelector<SVGElement>(`[data-id="${foco}"]`)?.focus({ preventScroll: true });
    pintarBoton();
  }

  const pintarBoton = (): void => {
    const b = mando?.boton('publicar');
    if (b) b.disabled = S.publicando;
  };

  /* ------------------------------------------------- lo que se puede hacer -- */

  async function apuntar(i: number): Promise<void> {
    const n = p.nombres.find((x) => !S.ranuras.some((r) => r?.n === x)) ?? p.nombres[0]!;
    S.ranuras[i] = nuevoSuscriptor(n);
    pintar();
    narrar('ob_apunta', { n });
  }

  /** Lo que ocurre cuando alguien se va. `como` fuerza el hábito (el guion) o lo deja al del control (el usuario). */
  async function irse(i: number, como: Habito = habito): Promise<void> {
    const r = S.ranuras[i];
    if (!r) return;
    if (r.e === 'on') {
      if (como === 'baja') { r.e = 'baja'; r.ord = 0; narrar('ob_baja', { n: r.n }); }
      else { r.e = 'fant'; r.sin = 0; r.ord = 0; narrar('ob_olvida', { n: r.n }); }
    }
    pintar();
  }

  async function tocar(i: number): Promise<void> {
    const r = S.ranuras[i];
    if (!r) return;
    if (r.e === 'on') return irse(i);
    if (r.e === 'baja') { r.e = 'on'; r.visto = null; r.ord = 0; narrar('ob_vuelve', { n: r.n }); }
    else { r.e = 'baja'; r.sin = 0; narrar('ob_limpia', { n: r.n }); }
    pintar();
  }

  /** Dónde empieza una etiqueta de ancho `w` que acompaña al sobre: centrada, salvo en estrecho, donde el camino va pegado al borde y se desplaza a la derecha para no recortarse. */
  const izquierda = (w: number): number => (G.ancho ? -w / 2 : -14);

  /* El sobre que viaja: con título (push) o vacío (pull). */
  function sobre(titulo: string | null): SVGGElement {
    const g = nodo('g');
    g.append(nodo('rect', { x: -12, y: -8, width: 24, height: 16, rx: 3, class: 'm-sol' }));
    g.append(nodo('path', { d: 'M-11,-6 L0,2 L11,-6', class: 'm-solapa' }));
    if (titulo) {
      const w = ancho(titulo, 15) / escala + 18;
      const x0 = izquierda(w);
      g.append(nodo('rect', { x: x0, y: -36, width: w, height: 22, rx: 11, class: 'm-forma m-ac' }));
      texto(g, x0 + w / 2, -25, titulo, 'm-txt m-ac');
    }
    capaAnim.append(g);
    return g;
  }
  function paquete(etiqueta: string): SVGGElement {
    const g = nodo('g');
    const w = ancho(etiqueta, 15) / escala + 16;
    const x0 = izquierda(w);
    g.append(nodo('rect', { x: x0, y: -11, width: w, height: 22, rx: 11, class: 'm-forma' }));
    texto(g, x0 + w / 2, 0, etiqueta, 'm-txt m-neg');
    capaAnim.append(g);
    return g;
  }
  /** Lleva `g` por el camino de la tarjeta `i`, de `desde` a `hasta` (fracciones del camino). */
  async function viaja(g: SVGGElement, i: number, desde: number, hasta: number): Promise<void> {
    const cam = caminos[i]!;
    const L = cam.getTotalLength();
    const puntos: Punto[] = [];
    const pasos = 24;
    for (let k = 0; k <= pasos; k++) {
      const pt = cam.getPointAtLength(L * (desde + ((hasta - desde) * k) / pasos));
      puntos.push({ x: pt.x, y: pt.y });
    }
    // El camino se mide en unidades de diseño; la duración, en píxeles de pantalla.
    await motor.viajar(g, puntos, 0.5 / escala);
  }

  async function entrega(i: number, orden: number, titulo: string): Promise<void> {
    const r = S.ranuras[i]!;
    const env = sobre(modo === 'push' ? titulo : null);
    try { await viaja(env, i, 0, 1); } finally { env.remove(); }
    r.ord = orden;
    if (r.e === 'fant') { r.sin++; pintar(); return; }
    if (modo === 'push') { r.visto = titulo; pintar(); return; }
    // Pull: el aviso llega vacío, el observador pregunta y el canal responde.
    r.esperando = true;
    pintar();
    await motor.dormir(180);
    const q = paquete(R('ob_pregunta'));
    try { await viaja(q, i, 1, 0); } finally { q.remove(); }
    const resp = paquete(titulo);
    try { await viaja(resp, i, 0, 1); } finally { resp.remove(); }
    r.esperando = false;
    r.visto = titulo;
    pintar();
  }

  async function publicar(): Promise<void> {
    if (S.publicando) return;
    S.publicando = true;
    S.invitar = false;
    const titulo = p.titulos[S.publicados % p.titulos.length]!;
    S.publicados++;
    S.ultimo = titulo;
    S.ranuras.forEach((r) => { if (r) r.ord = 0; });
    pintar();
    const c = G.canal;
    void onda(motor, capaAnim, c.x, c.y, c.r).catch(() => undefined);
    const destinos = S.ranuras.map((r, i) => (r && (r.e === 'on' || r.e === 'fant') ? i : -1)).filter((i) => i >= 0);
    if (!destinos.length) {
      narrar('ob_publica_nadie', { t: titulo });
      S.publicando = false;
      pintar();
      return;
    }
    narrar('ob_publica', { t: titulo, lista: destinos.map((i) => S.ranuras[i]!.n).join(', ') });
    // Los avisos salen de uno en uno, por orden: notificar es recorrer una lista.
    let orden = 0;
    await Promise.all(destinos.map((i, k) => motor.dormir(k * 260).then(() => entrega(i, ++orden, titulo))));
    const fantasma = destinos.map((i) => S.ranuras[i]!).find((r) => r.e === 'fant');
    if (fantasma) narrar('ob_fuga', { n: fantasma.n });
    else narrar(modo === 'pull' ? 'ob_pull' : 'ob_push');
    S.publicando = false;
    pintar();
  }

  const reiniciar = (): void => {
    S = inicial();
    capaAnim?.replaceChildren();
    if (capaFija) pintar();
  };

  /* ------------------------------------------------------------- guion y mando -- */

  const guion = crearGuion({
    motor,
    reiniciar,
    guion: p.guion,
    mando: () => mando,
    acciones: {
      intro: async () => { narrar('ob_intro'); },
      publicar,
      apuntar: async (i) => apuntar(Number(i)),
      baja: async (i) => irse(Number(i), 'baja'),
      olvida: async (i) => irse(Number(i), 'olvida'),
    },
  });

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'modo', etiqueta: R('ob_ctl_modo'), valor: modo, reinicia: false,
      opciones: [{ id: 'pull', etiqueta: R('ob_op_pull') }, { id: 'push', etiqueta: R('ob_op_push') }],
      alCambiar(v) { modo = v as Modo; narrar(modo === 'pull' ? 'ob_modo_pull' : 'ob_modo_push'); },
    },
    {
      tipo: 'opciones', id: 'habito', etiqueta: R('ob_ctl_habito'), valor: habito, reinicia: false,
      opciones: [{ id: 'baja', etiqueta: R('ob_op_baja') }, { id: 'olvida', etiqueta: R('ob_op_olvida') }],
      alCambiar(v) { habito = v as Habito; narrar(habito === 'baja' ? 'ob_habito_baja' : 'ob_habito_olvida'); },
    },
  ];

  mando = crearMando(contenedor, {
    total: guion.total,
    ir: guion.ir,
    texto: guion.texto,
    ocupado: guion.ocupado,
    controles,
    intervalo: 2600,
    acciones: [{ id: 'publicar', etiqueta: R('ob_btn_publicar'), icono: 'enviar', alPulsar: () => guion.tocar(publicar) }],
  });

  cerrarPieza(contenedor, p);
  dibujar();

  return {
    destruir(): void {
      motor.destruir();
      marco.destruir();
      mando?.destruir();
      contenedor.replaceChildren();
    },
  };
}


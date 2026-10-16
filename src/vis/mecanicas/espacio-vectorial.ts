/**
 * Mecánica «espacio-vectorial»: documentos como puntos y una consulta que busca a sus vecinos.
 *
 * ES LA ÚNICA MÁQUINA EN 3D, y está justificada: la similitud entre embeddings es geométrica —cercanía
 * y ángulo— y una proyección plana fija esconde qué puntos están realmente cerca. Girar el espacio y
 * compararlo con su proyección («Ver en 2D») es justo lo que hay que entender: dos puntos que en 2D se
 * montan pueden estar lejos en 3D.
 *
 * Los documentos son 24 puntos agrupados por tema (un `InstancedMesh`, sin texturas ni sombras salvo
 * los cuatro rótulos de tema). Se elige una consulta y una métrica —euclídea, Manhattan o coseno— y
 * se marcan sus k vecinos más cercanos. La lista de resultados es DOM y es común a las dos vistas: es
 * también la alternativa para quien no ve el espacio.
 *
 * Un solo contexto WebGL: se crea al entrar en 3D y se destruye al pasar a 2D y al salir de pantalla
 * (ver CON_WEBGL en montaje.ts). Sin WebGL, o con movimiento reducido, solo hay vista 2D.
 */

import { crearMando, type Control, type Mando } from '../controles';
import { alternativaTextual, movimientoReducido, nodo, paletaDe, resolver, temaActual, t } from '../lenguaje';
import type { Visualizacion } from '../lenguaje';
import { alCambiarTema } from '../../app/tema';
import { crearMarco, envolver, ancho, PX_SUB, lector, texto, linea, circulo, type Marco, type ParamsBase } from './marco';
import { crearEscena3D, soportaWebGL, type Escena3D } from '../escena3d';

type V3 = [number, number, number];

export interface ParametrosEspacio extends ParamsBase {
  rotulos: Record<string, string>;
  k: number;
  temas: Array<{ id: string; etiqueta: string }>;
  docs: Array<{ id: string; tema: string; etiqueta: string; v: V3 }>;
  consultas: Array<{ id: string; etiqueta: string; v: V3 }>;
}

const dist = {
  l2: (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  l1: (a: V3, b: V3): number => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]),
  cos: (a: V3, b: V3): number => {
    const na = Math.hypot(...a);
    const nb = Math.hypot(...b);
    if (!na || !nb) return 1;
    return 1 - (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (na * nb);
  },
};
type Metrica = keyof typeof dist;

export function crearEspacioVectorial(contenedor: HTMLElement, p: ParametrosEspacio): Visualizacion {
  const R = lector(p.rotulos);
  let consulta = p.consultas[0]!;
  let metrica: Metrica = 'l2';
  const puede3D = soportaWebGL() && !movimientoReducido();
  let vista: '3d' | '2d' = puede3D ? '3d' : '2d';
  let mando: Mando;
  let destruido = false;
  let ficha = 0; // identifica la vista viva: una carga asíncrona que llega tarde se descarta

  const caja = document.createElement('div');
  contenedor.append(caja);
  let vivo: { destruir(): void; actualizar(): void } | null = null;

  /* ------------------------------------------------------- ranking -- */
  function ranking(): Array<{ id: string; etiqueta: string; d: number; i: number }> {
    return p.docs
      .map((d, i) => ({ id: d.id, etiqueta: d.etiqueta, d: dist[metrica](consulta.v, d.v), i }))
      .sort((a, b) => a.d - b.d)
      .slice(0, p.k);
  }

  const panel = document.createElement('div');
  panel.className = 'vis-ranking';
  const tituloRanking = document.createElement('p');
  tituloRanking.className = 'vis-ranking-titulo';
  const lista = document.createElement('ol');
  panel.append(tituloRanking, lista);

  function pintarRanking(): void {
    const r = ranking();
    tituloRanking.textContent = R('ev_ranking', { q: consulta.etiqueta, k: p.k });
    lista.replaceChildren(...r.map((x) => {
      const li = document.createElement('li');
      const a = document.createElement('span');
      a.textContent = x.etiqueta;
      const b = document.createElement('span');
      b.className = 'vis-ranking-d';
      b.textContent = x.d.toFixed(2);
      li.append(a, ' ', b);
      return li;
    }));
    mando?.anunciar(R('ev_resumen', { q: consulta.etiqueta, m: R(`ev_m_${metrica}`), lista: r.map((x) => x.etiqueta).join('; ') }));
  }

  /* ---------------------------------------------------------- vista 2D -- */
  function crear2D(): { destruir(): void; actualizar(): void } {
    const marco: Marco = crearMarco(caja, p, { altoPara: (a, est) => (est ? 340 : Math.min(360, Math.max(300, Math.round(a * 0.42)))), dibujar: () => dibujar() });
    const xs = [...p.docs.map((d) => d.v), ...p.consultas.map((c) => c.v)];
    const min = [Math.min(...xs.map((v) => v[0])), Math.min(...xs.map((v) => v[1]))] as const;
    const max = [Math.max(...xs.map((v) => v[0])), Math.max(...xs.map((v) => v[1]))] as const;

    function dibujar(): void {
      if (!marco.W()) return;
      const g = marco.capa;
      g.replaceChildren();
      const W = marco.W();
      const H = marco.H();
      const pad = 22;
      const X = (v: V3): number => pad + ((v[0] - min[0]) / (max[0] - min[0])) * (W - 2 * pad);
      const Y = (v: V3): number => pad + ((max[1] - v[1]) / (max[1] - min[1])) * (H - 2 * pad - 24);
      const top = new Set(ranking().map((x) => x.i));
      p.docs.forEach((d, i) => {
        if (top.has(i)) linea(g, X(consulta.v), Y(consulta.v), X(d.v), Y(d.v), ['d-enlace', 'on', 'punteado'].join(' '), { 'stroke-width': 1.5 });
      });
      p.docs.forEach((d, i) => circulo(g, X(d.v), Y(d.v), top.has(i) ? 7 : 5, top.has(i) ? 'mq-doc mq-doc-top' : 'mq-doc'));
      const rombo = nodo('path', { d: `M${X(consulta.v)},${Y(consulta.v) - 10} l10,10 l-10,10 l-10,-10 z`, class: 'mq-consulta' });
      g.append(rombo);
      // rótulos de tema: cada uno prueba sitios alrededor de SU grupo (encima, debajo, a los lados) y
      // se queda con el que menos pisa la selección (resultados, consulta, líneas) y los otros rótulos
      const obstaculos: Array<[number, number]> = [[X(consulta.v), Y(consulta.v)]];
      p.docs.forEach((d, i) => { if (top.has(i)) obstaculos.push([X(d.v), Y(d.v)]); });
      const enlaces = p.docs.filter((_, i) => top.has(i)).map((d) => [X(consulta.v), Y(consulta.v), X(d.v), Y(d.v)] as const);
      const dentro = (r: { x0: number; x1: number; y0: number; y1: number }, px: number, py: number, m: number): boolean =>
        px > r.x0 - m && px < r.x1 + m && py > r.y0 - m && py < r.y1 + m;
      const cruza = (r: { x0: number; x1: number; y0: number; y1: number }, l: readonly [number, number, number, number]): boolean => {
        for (let s = 0; s <= 1; s += 0.05) if (dentro(r, l[0] + (l[2] - l[0]) * s, l[1] + (l[3] - l[1]) * s, 2)) return true;
        return false;
      };
      const puestas: Array<{ x0: number; x1: number; y0: number; y1: number }> = [];
      const rectDe = (x: number, y: number, w: number): { x0: number; x1: number; y0: number; y1: number } => ({ x0: x - w / 2, x1: x + w / 2, y0: y - 13, y1: y + 5 });
      for (const tm of p.temas) {
        const ds = p.docs.filter((d) => d.tema === tm.id);
        const w = ancho(tm.etiqueta, PX_SUB, 600);
        const xs = ds.map((d) => X(d.v));
        const ys = ds.map((d) => Y(d.v));
        const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
        const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
        const x0 = Math.min(...xs);
        const x1 = Math.max(...xs);
        const y0 = Math.min(...ys);
        const y1 = Math.max(...ys);
        const candidatos: Array<[number, number]> = [
          [cx, y0 - 14], [cx, y1 + 22], [x0 - w / 2 - 12, cy + 4], [x1 + w / 2 + 12, cy + 4],
          [x0 - w / 2 - 6, y0 - 12], [x1 + w / 2 + 6, y0 - 12], [x0 - w / 2 - 6, y1 + 20], [x1 + w / 2 + 6, y1 + 20],
          [cx, y0 - 32], [cx, y1 + 40],
        ];
        let mejor = { x: cx, y: y0 - 14, coste: Infinity };
        candidatos.forEach(([px, py], orden) => {
          const x = Math.min(W - w / 2 - 8, Math.max(w / 2 + 8, px));
          const y = Math.min(H - 40, Math.max(14, py));
          const r = rectDe(x, y, w);
          let coste = orden * 0.5 + Math.hypot(x - px, y - py) * 2;
          coste += obstaculos.filter(([ox, oy]) => dentro(r, ox, oy, 11)).length * 100;
          coste += enlaces.filter((l) => cruza(r, l)).length * 40;
          coste += puestas.filter((o) => r.x0 < o.x1 + 6 && r.x1 > o.x0 - 6 && r.y0 < o.y1 + 4 && r.y1 > o.y0 - 4).length * 100;
          // no tapar los puntos del propio grupo más de lo necesario
          coste += ds.filter((d) => dentro(r, X(d.v), Y(d.v), 6)).length * 15;
          if (coste < mejor.coste) mejor = { x, y, coste };
        });
        puestas.push(rectDe(mejor.x, mejor.y, w));
        texto(g, mejor.x, mejor.y, tm.etiqueta, 'd-sub d-cab d-halo');
      }
      const ls = envolver(R('ev_nota_2d'), W - 16, 13);
      ls.forEach((l, k) => texto(g, 8, H - 12 - (ls.length - 1 - k) * 17, l, 'd-sub', 'start'));
    }
    dibujar();
    return {
      actualizar: dibujar,
      destruir() { marco.destruir(); caja.replaceChildren(); },
    };
  }

  /* ---------------------------------------------------------- vista 3D -- */
  async function crear3D(mia: number): Promise<{ destruir(): void; actualizar(): void } | null> {
    const r = await crearEscena3D({
      contenedor: caja, etiqueta: R('ev_canvas_aria'), alternativaTexto: '', resolucionRespaldo: '', transparente: true,
    });
    if ('respaldo' in r) { r.respaldo.destruir(); return null; }
    if (destruido || mia !== ficha) { r.escena3d.visualizacion.destruir(); return null; }
    const e: Escena3D = r.escena3d;
    const { THREE } = e;
    e.camara.position.set(0, 3, 17);
    e.camara.lookAt(0, 0, 0);
    const grupo = new THREE.Group();
    e.escena.add(grupo);

    const geo = new THREE.IcosahedronGeometry(0.22, 1);
    const mat = new THREE.MeshBasicMaterial();
    const docs = new THREE.InstancedMesh(geo, mat, p.docs.length);
    const m4 = new THREE.Matrix4();
    p.docs.forEach((d, i) => { m4.makeTranslation(d.v[0], d.v[1], d.v[2]); docs.setMatrixAt(i, m4); });
    grupo.add(docs);

    const geoQ = new THREE.OctahedronGeometry(0.55, 0);
    const matQ = new THREE.MeshBasicMaterial();
    const malla = new THREE.Mesh(geoQ, matQ);
    grupo.add(malla);

    const geoL = new THREE.BufferGeometry();
    const matL = new THREE.LineBasicMaterial();
    const lineas = new THREE.LineSegments(geoL, matL);
    grupo.add(lineas);

    // aro del color del fondo detrás de cada resultado: si dos se montan en pantalla, se siguen viendo dos
    const geoH = new THREE.IcosahedronGeometry(0.22 * 1.1 * 1.35, 1);
    const matH = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
    const aros = new THREE.InstancedMesh(geoH, matH, p.k);
    grupo.add(aros);

    const sprites: Array<{ s: import('three').Sprite; tex: import('three').CanvasTexture; tema: string; docs: V3[] }> = [];
    function crearEtiquetas(): void {
      for (const sp of sprites.splice(0)) { e.escena.remove(sp.s); sp.tex.dispose(); sp.s.material.dispose(); }
      const pal = paletaDe(p.familia_id, temaActual());
      for (const tm of p.temas) {
        const ds = p.docs.filter((d) => d.tema === tm.id);
        const c = document.createElement('canvas');
        c.width = 320; c.height = 64;
        const ctx = c.getContext('2d')!;
        ctx.font = '600 30px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = 9;
        ctx.strokeStyle = temaActual() === 'claro' ? '#FFFFFF' : '#141310';
        ctx.strokeText(tm.etiqueta, 160, 34);
        ctx.fillStyle = pal.senal;
        ctx.fillText(tm.etiqueta, 160, 34);
        const tex = new THREE.CanvasTexture(c);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
        s.renderOrder = 10;
        e.escena.add(s);
        sprites.push({ s, tex, tema: tm.id, docs: ds.map((d) => d.v) });
      }
    }

    // el número de cada resultado, el mismo que en la lista de debajo: es lo que los hace distinguibles aunque se monten
    const numeros: Array<{ s: import('three').Sprite; tex: import('three').CanvasTexture }> = [];
    function crearNumeros(): void {
      for (const n of numeros.splice(0)) { e.escena.remove(n.s); n.tex.dispose(); n.s.material.dispose(); }
      const pal = paletaDe(p.familia_id, temaActual());
      for (let j = 0; j < p.k; j++) {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const ctx = c.getContext('2d')!;
        ctx.font = '700 40px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = 10;
        ctx.strokeStyle = temaActual() === 'claro' ? '#FFFFFF' : '#141310';
        ctx.strokeText(String(j + 1), 32, 34);
        ctx.fillStyle = pal.acento;
        ctx.fillText(String(j + 1), 32, 34);
        const tex = new THREE.CanvasTexture(c);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
        s.renderOrder = 11;
        e.escena.add(s);
        numeros.push({ s, tex });
      }
    }

    function colorear(): void {
      const pal = paletaDe(p.familia_id, temaActual());
      matQ.color.set(pal.senal);
      matL.color.set(pal.acento);
      matH.color.set(temaActual() === 'claro' ? '#FFFFFF' : '#141310');
      const top = new Set(ranking().map((x) => x.i));
      const cn = new THREE.Color(pal.neutro);
      const ca = new THREE.Color(pal.acento);
      p.docs.forEach((_, i) => docs.setColorAt(i, top.has(i) ? ca : cn));
      if (docs.instanceColor) docs.instanceColor.needsUpdate = true;
      // los resultados, algo más grandes (sin tapar rótulos ni formar mancha)
      p.docs.forEach((d, i) => { m4.makeScale(top.has(i) ? 1.1 : 1, top.has(i) ? 1.1 : 1, top.has(i) ? 1.1 : 1).setPosition(d.v[0], d.v[1], d.v[2]); docs.setMatrixAt(i, m4); });
      docs.instanceMatrix.needsUpdate = true;
      ranking().forEach((x, j) => { m4.makeTranslation(...p.docs[x.i]!.v); aros.setMatrixAt(j, m4); });
      aros.count = Math.min(p.k, ranking().length);
      aros.instanceMatrix.needsUpdate = true;
    }
    function actualizar(): void {
      malla.position.set(...consulta.v);
      const pts: number[] = [];
      for (const x of ranking()) pts.push(...consulta.v, ...p.docs[x.i]!.v);
      geoL.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      colorear();
    }
    /**
     * Los rótulos de tema se colocan en pantalla, cada fotograma: pegados a la parte de arriba de SU
     * grupo y, si ahí estorbarían a la selección (resultados, consulta) o a otro rótulo, se prueban
     * otros sitios alrededor del grupo (el gira, así que no hay un sitio fijo bueno).
     */
    const v3 = new THREE.Vector3();
    // píxeles de pantalla → unidades de mundo a la distancia de la cámara
    const unidades = (px: number, H: number): [number, number, number] => {
      const u = (px * 2 * Math.tan((e.camara.fov * Math.PI) / 360) * e.camara.position.length()) / H;
      return [u, u, 1];
    };
    function colocarEtiquetas(): void {
      const W = e.render.domElement.clientWidth;
      const H = e.render.domElement.clientHeight;
      if (!W || !H) return;
      grupo.updateMatrixWorld(true);
      const aPantalla = (v: V3): { x: number; y: number; z: number } => {
        v3.set(...v).applyMatrix4(grupo.matrixWorld).project(e.camara);
        return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, z: v3.z };
      };
      const top = new Set(ranking().map((x) => x.i));
      // números: junto a cada resultado, hacia fuera del centro de la selección
      const rk = ranking().map((x) => aPantalla(p.docs[x.i]!.v));
      const mx = rk.reduce((a, q) => a + q.x, 0) / (rk.length || 1);
      const my = rk.reduce((a, q) => a + q.y, 0) / (rk.length || 1);
      numeros.forEach((n, j) => {
        const q = rk[j];
        n.s.visible = !!q;
        if (!q) return;
        let dx = q.x - mx;
        let dy = q.y - my;
        const l = Math.hypot(dx, dy);
        if (l < 4) { dx = 0.6; dy = -0.8; } else { dx /= l; dy /= l; }
        const px = q.x + dx * 17;
        const py = q.y + dy * 17;
        const lado = Math.min(26, Math.max(18, H * 0.075));
        n.s.scale.set(...(unidades(lado, H)));
        n.s.position.set(px / W * 2 - 1, 1 - py / H * 2, q.z).unproject(e.camara);
      });
      const obst = [aPantalla(consulta.v), ...p.docs.filter((_, i) => top.has(i)).map((d) => aPantalla(d.v))];
      // los 5 de ancho del sprite en mundo, a la distancia de la cámara, en píxeles de pantalla
      const pxEt = Math.min(W * 0.3, 104);
      const anchoEt = pxEt * 0.55;
      const cajas: Array<{ x0: number; x1: number; y0: number; y1: number }> = [];
      for (const sp of sprites) {
        const pts = sp.docs.map(aPantalla);
        const x0 = Math.min(...pts.map((q) => q.x));
        const x1 = Math.max(...pts.map((q) => q.x));
        const y0 = Math.min(...pts.map((q) => q.y));
        const y1 = Math.max(...pts.map((q) => q.y));
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        const hw = anchoEt / 2;
        { const [u] = unidades(pxEt / 0.55, H); sp.s.scale.set(u, u / 5, 1); }
        const cand: Array<[number, number]> = [
          [cx, y0 - 20], [cx, y1 + 22], [x0 - hw - 10, cy], [x1 + hw + 10, cy],
          [x0 - hw, y0 - 16], [x1 + hw, y0 - 16], [x0 - hw, y1 + 18], [x1 + hw, y1 + 18], [cx, y0 - 44], [cx, y1 + 46],
        ];
        let mejor = { x: cx, y: y0 - 20, c: Infinity };
        cand.forEach(([px, py], orden) => {
          const x = Math.min(W - hw - 4, Math.max(hw + 4, px));
          const y = Math.min(H - 12, Math.max(12, py));
          const r = { x0: x - hw, x1: x + hw, y0: y - 11, y1: y + 11 };
          let c = orden * 0.5 + Math.hypot(x - px, y - py) * 2;
          c += obst.filter((o) => o.x > r.x0 - 10 && o.x < r.x1 + 10 && o.y > r.y0 - 10 && o.y < r.y1 + 10).length * 100;
          c += cajas.filter((o) => r.x0 < o.x1 + 6 && r.x1 > o.x0 - 6 && r.y0 < o.y1 + 4 && r.y1 > o.y0 - 4).length * 100;
          c += pts.filter((o) => o.x > r.x0 - 4 && o.x < r.x1 + 4 && o.y > r.y0 - 4 && o.y < r.y1 + 4).length * 12;
          if (c < mejor.c) mejor = { x, y, c };
        });
        cajas.push({ x0: mejor.x - hw, x1: mejor.x + hw, y0: mejor.y - 11, y1: mejor.y + 11 });
        // de pantalla a mundo, a la profundidad del centro del grupo
        const zc = pts.reduce((a, q) => a + q.z, 0) / pts.length;
        sp.s.position.set(mejor.x / W * 2 - 1, 1 - mejor.y / H * 2, zc).unproject(e.camara);
      }
    }
    crearEtiquetas();
    crearNumeros();
    actualizar();
    const bajaTema = alCambiarTema(() => { crearEtiquetas(); crearNumeros(); colorear(); });

    // girar arrastrando o con las flechas; solo gira solo si nadie lo toca
    let rotY = 0.5;
    let rotX = 0.25;
    let arrastre: { x: number; y: number } | null = null;
    let ultimo = 0;
    let sinTocar = true;
    const lienzo = e.render.domElement;
    lienzo.tabIndex = 0;
    lienzo.style.touchAction = 'pan-y';
    lienzo.addEventListener('pointerdown', (ev) => { arrastre = { x: ev.clientX, y: ev.clientY }; sinTocar = false; lienzo.setPointerCapture(ev.pointerId); });
    lienzo.addEventListener('pointermove', (ev) => {
      if (!arrastre) return;
      rotY += (ev.clientX - arrastre.x) * 0.01;
      rotX = Math.max(-1.2, Math.min(1.2, rotX + (ev.clientY - arrastre.y) * 0.01));
      arrastre = { x: ev.clientX, y: ev.clientY };
    });
    const suelta = (): void => { arrastre = null; };
    lienzo.addEventListener('pointerup', suelta);
    lienzo.addEventListener('pointercancel', suelta);
    lienzo.addEventListener('keydown', (ev) => {
      const d: Record<string, [number, number]> = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] };
      const v = d[ev.key];
      if (!v) return;
      ev.preventDefault(); ev.stopPropagation(); sinTocar = false;
      rotY += v[0]; rotX = Math.max(-1.2, Math.min(1.2, rotX + v[1]));
    });
    // Encuadre: el grupo gira alrededor del centro de la selección (consulta y resultados) y la cámara
    // se acerca hasta que esa selección llena el lienzo. Los resultados son vecinos, así que a la
    // distancia de la vista general se montarían unos sobre otros.
    const centro = new THREE.Vector3();
    let dist = 0;
    const objetivo = new THREE.Vector3();
    function encuadrar(dt: number): void {
      const sel = [consulta.v, ...ranking().map((x) => p.docs[x.i]!.v)];
      objetivo.set(0, 0, 0);
      for (const v of sel) objetivo.add(v3.set(...v));
      objetivo.divideScalar(sel.length);
      const radio = Math.max(...sel.map((v) => v3.set(...v).distanceTo(objetivo)));
      const d = Math.min(17, Math.max(6, radio * 2.6 + 2.5));
      const k = dist ? 1 - Math.exp(-dt * 5) : 1;
      centro.lerp(objetivo, k);
      dist = dist ? dist + (d - dist) * k : d;
      e.camara.position.set(0, dist * 0.18, dist);
      e.camara.lookAt(0, 0, 0);
      grupo.position.copy(centro).applyEuler(grupo.rotation).negate();
    }
    e.animar((tt) => {
      const dt = Math.min(0.25, tt - ultimo);
      ultimo = tt;
      if (sinTocar) rotY += dt * 0.18;
      grupo.rotation.set(rotX, rotY, 0);
      encuadrar(dt);
      colocarEtiquetas();
    });

    return {
      actualizar,
      destruir() {
        bajaTema();
        for (const sp of sprites) { sp.tex.dispose(); sp.s.material.dispose(); }
        for (const n of numeros) { n.tex.dispose(); n.s.material.dispose(); }
        geoL.dispose();
        matL.dispose();
        geoH.dispose();
        matH.dispose();
        e.visualizacion.destruir();
        caja.replaceChildren();
      },
    };
  }

  async function montarVista(): Promise<void> {
    vivo?.destruir();
    vivo = null;
    caja.replaceChildren();
    const mia = ++ficha;
    if (vista === '3d') {
      const v = await crear3D(mia);
      if (mia !== ficha || destruido) { v?.destruir(); return; }
      if (!v) { vista = '2d'; if (boton) boton.disabled = true; await montarVista(); return; }
      vivo = v;
    } else {
      vivo = crear2D();
    }
    pintarRanking();
    ponerBoton();
  }

  /* ------------------------------------------------------ controles -- */
  let boton: HTMLButtonElement | null = null;
  function ponerBoton(): void {
    if (!boton) return;
    const txt = vista === '3d' ? t('vis.ver_en_2d') : t('vis.ver_en_3d');
    const span = boton.querySelector('span');
    if (span) span.textContent = txt;
    boton.title = txt;
  }

  const controles: Control[] = [
    {
      tipo: 'opciones', id: 'metrica', etiqueta: R('ctl_metrica'),
      opciones: [{ id: 'l2', etiqueta: R('ev_m_l2') }, { id: 'l1', etiqueta: R('ev_m_l1') }, { id: 'cos', etiqueta: R('ev_m_cos') }], valor: metrica,
      alCambiar(v) { metrica = v as Metrica; vivo?.actualizar(); pintarRanking(); },
    },
    {
      tipo: 'opciones', id: 'consulta', etiqueta: R('ctl_consulta'),
      opciones: p.consultas.map((c) => ({ id: c.id, etiqueta: c.etiqueta })), valor: consulta.id,
      alCambiar(v) { consulta = p.consultas.find((c) => c.id === v)!; vivo?.actualizar(); pintarRanking(); },
    },
  ];
  mando = crearMando(contenedor, {
    total: () => 0, ir: () => undefined, texto: () => '', controles,
    acciones: puede3D ? [{ id: 'vista', etiqueta: t('vis.ver_en_2d'), alPulsar() { vista = vista === '3d' ? '2d' : '3d'; void montarVista(); } }] : [],
  });
  if (puede3D) boton = mando.boton('vista') ?? null;
  contenedor.append(panel);
  alternativaTextual(contenedor, p.alternativa);
  resolver(contenedor, p.resolucion);
  void montarVista();

  return {
    destruir() {
      destruido = true;
      ficha++;
      vivo?.destruir();
      mando.destruir();
      contenedor.replaceChildren();
    },
  };
}

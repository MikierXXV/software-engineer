/**
 * Registro de visualizaciones: dado el id de una pieza de contenido, entrega su visualización.
 *
 * DOS FORMAS DE RESOLVERSE, Y LA PRIMERA DEBE SER LA MAYORITARIA:
 *
 *  1. **Mecánica parametrizada.** La ficha declara `visualizacion.mecanica` y `visualizacion.parametros`,
 *     y aquí solo se despacha. El parecido de familia queda garantizado por construcción en vez de
 *     por disciplina, y añadir una pieza de contenido no toca código.
 *  2. **Pieza propia.** Solo cuando el contenido no encaja en ninguna mecánica. Son las excepciones
 *     justificadas, no el caso general. Si las propias empiezan a ser mayoría, lo que falta es una
 *     mecánica nueva.
 *
 * Todo se carga con import() dinámico: el recorrido no descarga la visualización de una pieza hasta
 * que el usuario entra en ella.
 *
 * scripts/validar-contenido.mjs lee este fichero y comprueba que toda mecánica declarada en el
 * contenido existe aquí. Por eso las claves se escriben literales y no se generan: si se calcularan,
 * el validador no podría verlas.
 */

import type { Visualizacion } from './lenguaje';

/** Firma común: cada mecánica recibe su contenedor y los parámetros que declara la ficha. */
type Fabrica = (contenedor: HTMLElement, parametros: unknown) => Visualizacion | Promise<Visualizacion>;

const MECANICAS: Record<string, () => Promise<Fabrica>> = {
  diagrama: async () => {
    const m = await import('./mecanicas/diagrama');
    return (c, p) => m.crearDiagrama(c, p as Parameters<typeof m.crearDiagrama>[1]);
  },
  eje: async () => {
    const m = await import('./mecanicas/eje');
    return (c, p) => m.crearEje(c, p as Parameters<typeof m.crearEje>[1]);
  },
  'traza-array': async () => {
    const m = await import('./mecanicas/traza-array');
    return (c, p) => m.crearTrazaArray(c, p as Parameters<typeof m.crearTrazaArray>[1]);
  },
  'curva-de-coste': async () => {
    const m = await import('./mecanicas/curva-de-coste');
    return (c, p) => m.crearCurvaDeCoste(c, p as Parameters<typeof m.crearCurvaDeCoste>[1]);
  },
  'recorrido-grafo': async () => {
    const m = await import('./mecanicas/recorrido-grafo');
    return (c, p) => m.crearRecorridoGrafo(c, p as Parameters<typeof m.crearRecorridoGrafo>[1]);
  },
  'pila-y-tabla': async () => {
    const m = await import('./mecanicas/pila-y-tabla');
    return (c, p) => m.crearPilaYTabla(c, p as Parameters<typeof m.crearPilaYTabla>[1]);
  },
  'estructura-viva': async () => {
    const m = await import('./mecanicas/estructura-viva');
    return (c, p) => m.crearEstructuraViva(c, p as Parameters<typeof m.crearEstructuraViva>[1]);
  },
  'simulador-de-carga': async () => {
    const m = await import('./mecanicas/simulador-de-carga');
    return (c, p) => m.crearSimuladorDeCarga(c, p as Parameters<typeof m.crearSimuladorDeCarga>[1]);
  },
  'indexacion-geoespacial': async () => {
    const m = await import('./mecanicas/indexacion-geoespacial');
    return (c, p) => m.crearIndexacionGeo(c, p as Parameters<typeof m.crearIndexacionGeo>[1]);
  },
  'espacio-vectorial': async () => {
    const m = await import('./mecanicas/espacio-vectorial');
    return (c, p) => m.crearEspacioVectorial(c, p as Parameters<typeof m.crearEspacioVectorial>[1]);
  },
  // Las tres máquinas de oro de la fase 2: piezas únicas con el motor común de src/vis/motor.ts.
  'observador-vivo': async () => {
    const m = await import('./mecanicas/observador-vivo');
    return (c, p) => m.crearObservadorVivo(c, p as Parameters<typeof m.crearObservadorVivo>[1]);
  },
  'pila-cola-viva': async () => {
    const m = await import('./mecanicas/pila-cola-viva');
    return (c, p) => m.crearPilaColaViva(c, p as Parameters<typeof m.crearPilaColaViva>[1]);
  },
  'cache-viva': async () => {
    const m = await import('./mecanicas/cache-viva');
    return (c, p) => m.crearCacheViva(c, p as Parameters<typeof m.crearCacheViva>[1]);
  },
  'cortacircuitos-vivo': async () => {
    const m = await import('./mecanicas/cortacircuitos-vivo');
    return (c, p) => m.crearCortacircuitosVivo(c, p as Parameters<typeof m.crearCortacircuitosVivo>[1]);
  },
  'balanceo-vivo': async () => {
    const m = await import('./mecanicas/balanceo-vivo');
    return (c, p) => m.crearBalanceoVivo(c, p as Parameters<typeof m.crearBalanceoVivo>[1]);
  },
  'tabla-hash-viva': async () => {
    const m = await import('./mecanicas/tabla-hash-viva');
    return (c, p) => m.crearTablaHashViva(c, p as Parameters<typeof m.crearTablaHashViva>[1]);
  },
  'recursion-viva': async () => {
    const m = await import('./mecanicas/recursion-viva');
    return (c, p) => m.crearRecursionViva(c, p as Parameters<typeof m.crearRecursionViva>[1]);
  },
  'ordenacion-viva': async () => {
    const m = await import('./mecanicas/ordenacion-viva');
    return (c, p) => m.crearOrdenacionViva(c, p as Parameters<typeof m.crearOrdenacionViva>[1]);
  },
  'busqueda-viva': async () => {
    const m = await import('./mecanicas/busqueda-viva');
    return (c, p) => m.crearBusquedaViva(c, p as Parameters<typeof m.crearBusquedaViva>[1]);
  },
  'array-lista-viva': async () => {
    const m = await import('./mecanicas/array-lista-viva');
    return (c, p) => m.crearArrayListaViva(c, p as Parameters<typeof m.crearArrayListaViva>[1]);
  },
  'dinamica-viva': async () => {
    const m = await import('./mecanicas/dinamica-viva');
    return (c, p) => m.crearDinamicaViva(c, p as Parameters<typeof m.crearDinamicaViva>[1]);
  },
  'arboles-vivos': async () => {
    const m = await import('./mecanicas/arboles-vivos');
    return (c, p) => m.crearArbolesVivos(c, p as Parameters<typeof m.crearArbolesVivos>[1]);
  },
  'grafo-viva': async () => {
    const m = await import('./mecanicas/grafo-viva');
    return (c, p) => m.crearGrafoViva(c, p as Parameters<typeof m.crearGrafoViva>[1]);
  },
  // Añade aquí cada mecánica nueva. Una mecánica se justifica cuando cubre una promesa que ninguna
  // de las existentes puede cumplir sin desvirtuarla, no cuando apetece una forma distinta.
};

/**
 * Piezas con implementación propia, indexadas por id de contenido.
 *
 * RECIBEN SUS RÓTULOS DESDE LA FICHA, igual que las mecánicas reciben sus parámetros. Llevarlos
 * escritos dentro parece más cómodo y es exactamente lo que deja piezas hablando en el idioma
 * equivocado el día que se traduce el sitio. El texto visible pertenece al contenido, no al código.
 */
type FabricaPropia = (c: HTMLElement, textos: unknown) => Visualizacion | Promise<Visualizacion>;

const PROPIAS: Record<string, () => Promise<FabricaPropia>> = {
  // 'id-de-la-pieza': async () => {
  //   const m = await import('./mi-pieza');
  //   return (c, t) => m.crearMiPieza(c, t as Parameters<typeof m.crearMiPieza>[1]);
  // },
};

export interface FichaVisualizacion {
  mecanica?: string;
  parametros?: unknown;
  /** Rótulos de una pieza propia. Las mecánicas los llevan dentro de `parametros`. */
  textos?: unknown;
}

export function tieneVisualizacion(id: string, vis: FichaVisualizacion | undefined): boolean {
  return Boolean(PROPIAS[id] ?? (vis?.mecanica && MECANICAS[vis.mecanica]));
}

/**
 * Instancia la visualización de una pieza. La propia tiene prioridad: si un contenido acaba
 * necesitando tratamiento particular, basta con añadirlo a PROPIAS sin tocar su ficha.
 */
export async function crearVisualizacion(
  id: string,
  vis: FichaVisualizacion | undefined,
  contenedor: HTMLElement,
): Promise<Visualizacion> {
  const propia = PROPIAS[id];
  if (propia) {
    const fabrica = await propia();
    return fabrica(contenedor, vis?.textos);
  }

  if (!vis?.mecanica) throw new Error(`"${id}" no declara mecánica ni tiene pieza propia`);
  const cargar = MECANICAS[vis.mecanica];
  if (!cargar) throw new Error(`Mecánica desconocida en "${id}": ${vis.mecanica}`);

  const fabrica = await cargar();
  return fabrica(contenedor, vis.parametros);
}

/** Se exportan para no duplicar las listas en bancos de pruebas ni en el validador. */
export const MECANICAS_DISPONIBLES = Object.keys(MECANICAS);
export const IDS_PROPIAS = Object.keys(PROPIAS);

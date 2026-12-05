/**
 * Carga del contenido: familias, conceptos y rutas de aprendizaje, del idioma del documento.
 * Todo es texto de content/<idioma>/; las máquinas (visualizaciones) se declaran en cada concepto
 * y se construyen aparte.
 */

export interface Familia {
  id: string;
  nombre: string;
  descripcion: string;
  orden: number;
  color_acento: { claro: string; oscuro: string };
}

export interface Concepto {
  id: string;
  familia_id: string;
  orden: number;
  simbolo: string;
  titulo: string;
  sinonimos?: string[];
  resumen: string;
  /** Formato antiguo (tres párrafos). Un concepto tiene `desarrollo` o bloques, ver `conBloques`. */
  desarrollo?: string;
  idea?: string;
  analogia?: { origen: 'fuente' | 'editorial'; items: Array<{ titulo: string; texto: string; icono: string }> };
  pasos?: Array<{ titulo: string; texto: string }>;
  ejemplo?: {
    tipo: 'codigo' | 'comparativa';
    titulo: string;
    intro?: string;
    lenguaje?: string;
    variantes?: Array<{ etiqueta: string; codigo: string; nota?: string }>;
    aviso_codigo?: string;
    columnas?: string[];
    filas?: Array<{ criterio: string; valores: string[] }>;
  };
  error_tipico?: { titulo: string; texto: string };
  cuando?: { si: string[]; no?: string[]; no_titulo?: 'cuando_no' | 'ojo_con' };
  detalles?: Array<{ titulo: string; texto: string }>;
  puntos_clave: string[];
  matices?: string[];
  video: {
    id: string;
    titulo: string;
    inicio: string;
    segundos: number;
    url: string;
    que_cuenta: string;
    capitulos?: Array<{ inicio: number; titulo: string }>;
  };
  tambien_en?: Array<{ id: string; titulo: string }>;
  relacionados: string[];
  maquina: { tecnica: 'svg' | 'canvas' | '3d'; idea: string; interaccion: string; justificacion_3d?: string };
}

/**
 * Lo que la portada y el buscador necesitan de cada concepto. Es lo único que viaja en el paquete
 * inicial: la ficha completa y la máquina se piden al abrir el concepto (ver `cargarConcepto`).
 * Lo compone scripts/componer-indices.mjs.
 */
export interface ConceptoIndice {
  id: string;
  familia_id: string;
  orden: number;
  simbolo: string;
  titulo: string;
  sinonimos?: string[];
  resumen: string;
  video: { url: string };
  /** Tipo de máquina, para el filtro de la Tabla. */
  tipo: string | null;
}

/** Una versión de un reel: la principal (`a`) o la de juego (`b`). Las rutas son relativas a public/. */
export interface VersionReel {
  video: string;
  poster: string;
  miniatura: string;
  duracion: number;
  bytes: number;
  descripcion: string;
}

/** Las dos versiones comparten voz, así que título y transcripción son uno. */
export interface Reel {
  concepto: string;
  titulo: string;
  transcripcion: string[];
  a: VersionReel;
  b?: VersionReel;
}

export interface Ruta {
  id: string;
  nombre: string;
  descripcion: string;
  conceptos: string[];
}

const ficherosFamilias = import.meta.glob<{ default: { familias: Familia[] } }>('../../content/*/familias.json', { eager: true });
const ficherosRutas = import.meta.glob<{ default: { rutas: Ruta[] } }>('../../content/*/rutas.json', { eager: true });
const ficherosIndices = import.meta.glob<{ default: { conceptos: ConceptoIndice[] } }>('../../content/indices/*.json', { eager: true });
const cargadoresConceptos = import.meta.glob<{ default: Concepto }>('../../content/*/conceptos/*.json');

const idioma = () => document.documentElement.lang || 'es';
const delIdioma = <T>(ficheros: Record<string, { default: T }>): T[] =>
  Object.entries(ficheros).filter(([ruta]) => ruta.includes(`/${idioma()}/`)).map(([, m]) => m.default);

export const FAMILIAS: Familia[] = (delIdioma(ficherosFamilias)[0]?.familias ?? []).slice().sort((a, b) => a.orden - b.orden);
export const RUTAS: Ruta[] = delIdioma(ficherosRutas)[0]?.rutas ?? [];

const ordenFamilia = (id: string) => FAMILIAS.find((f) => f.id === id)?.orden ?? Number.MAX_SAFE_INTEGER;

/** Orden de la Tabla: primero la familia, luego el concepto dentro de ella. */
export const CONCEPTOS: ConceptoIndice[] = (Object.entries(ficherosIndices)
  .find(([ruta]) => ruta.endsWith(`/${idioma()}.json`))?.[1].default.conceptos ?? [])
  .slice()
  .sort((a, b) => ordenFamilia(a.familia_id) - ordenFamilia(b.familia_id) || a.orden - b.orden);

export const conceptoPorId = (id: string): ConceptoIndice | undefined => CONCEPTOS.find((c) => c.id === id);

const ficheroReels = import.meta.glob<{ default: { reels: Reel[] } }>('../../content/reels.json', { eager: true });
/** Los reels están en español: en otro idioma no hay ninguno. Salen en el orden de la Tabla. */
const manifiesto = idioma() === 'es' ? Object.values(ficheroReels)[0]?.default.reels ?? [] : [];
export const REELS: Reel[] = CONCEPTOS.flatMap((c) => manifiesto.find((r) => r.concepto === c.id) ?? []);
export const reelDeConcepto = (id: string): Reel | undefined => REELS.find((r) => r.concepto === id);

/** La ficha completa de un concepto, bajo demanda. */
export async function cargarConcepto(id: string): Promise<Concepto | undefined> {
  const cargar = Object.entries(cargadoresConceptos).find(([ruta]) => ruta.endsWith(`/${idioma()}/conceptos/${id}.json`))?.[1];
  return cargar ? (await cargar()).default : undefined;
}
export const familiaPorId = (id: string): Familia | undefined => FAMILIAS.find((f) => f.id === id);
export const rutaPorId = (id: string): Ruta | undefined => RUTAS.find((r) => r.id === id);

/** Sin tildes ni mayúsculas, para que «arbol» encuentre «Árbol». */
export const normalizar = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Puntuación de un concepto para una búsqueda: título y símbolo pesan más que el resumen. */
export function puntuar(c: ConceptoIndice, consulta: string): number {
  const q = normalizar(consulta.trim());
  if (!q) return 1;
  const campos: Array<[string, number]> = [
    [c.titulo, 4],
    [c.simbolo, 4],
    [(c.sinonimos ?? []).join(' '), 3],
    [c.resumen, 1],
  ];
  return campos.reduce((suma, [texto, peso]) => suma + (normalizar(texto).includes(q) ? peso : 0), 0);
}

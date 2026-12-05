/**
 * Rutas en el fragmento (`#/...`), porque el sitio se publica en GitHub Pages, que solo sirve
 * ficheros: una ruta normal recargada daría un 404 del propio servidor.
 *
 *   #/            portada con buscador y la Tabla    (#/?q=hash búsqueda, #/?f=<familia> y #/?m=<tipo de máquina> filtradas)
 *   #/c/<id>      concepto                           (#/c/<id>?r=<ruta> dentro de una ruta)
 *   #/r/<id>      ruta de aprendizaje
 *   #/reels       todos los reels publicados (solo en español)
 */

export interface RutaActual {
  vista: 'portada' | 'concepto' | 'ruta' | 'reels';
  id?: string;
  busqueda?: string;
  familia?: string;
  /** Filtro por tipo de máquina. */
  tipo?: string;
  ruta?: string;
}

export function rutaActual(): RutaActual {
  const [camino = '', consulta] = location.hash.replace(/^#\/?/, '').split('?');
  const p = new URLSearchParams(consulta ?? '');
  const partes = camino.split('/').filter(Boolean);
  if (partes[0] === 'c' && partes[1]) return { vista: 'concepto', id: partes[1], ruta: p.get('r') ?? undefined };
  if (partes[0] === 'r' && partes[1]) return { vista: 'ruta', id: partes[1] };
  if (partes[0] === 'reels') return { vista: 'reels' };
  return { vista: 'portada', busqueda: p.get('q') ?? '', familia: p.get('f') ?? undefined, tipo: p.get('m') ?? undefined };
}

export function enlace(r: RutaActual): string {
  const p = new URLSearchParams();
  if (r.vista === 'portada') {
    if (r.busqueda) p.set('q', r.busqueda);
    if (r.familia) p.set('f', r.familia);
    if (r.tipo) p.set('m', r.tipo);
  }
  if (r.vista === 'concepto' && r.ruta) p.set('r', r.ruta);
  const camino = r.vista === 'concepto' ? `c/${r.id}` : r.vista === 'ruta' ? `r/${r.id}` : r.vista === 'reels' ? 'reels' : '';
  const consulta = p.toString();
  return `#/${camino}${consulta ? `?${consulta}` : ''}`;
}

export function alCambiarRuta(fn: (r: RutaActual) => void): void {
  addEventListener('hashchange', () => fn(rutaActual()));
}

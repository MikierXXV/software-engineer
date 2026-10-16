// Comprueba las fichas borrador: que el JSON sea válido, que no haya relleno, que los minutos
// existan y que no se copien frases de la transcripción.
// Uso (desde fuentes/): node --experimental-strip-types scripts/validar-fichas.ts [ids…]
// Sin ids, revisa todas las de fichas-borrador/.
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const RELLENO = /concepto principal|explicación detallada|punto clave \d|idea visual|^interacción$|^descripci[oó]n$|concepto educativo del video/i;
const FAMILIAS = new Set(['ia-agentes', 'fundamentos-cs', 'diseno-software', 'arquitectura', 'backend', 'frontend', 'bases-de-datos', 'cloud-devops', 'herramientas', 'proceso']);

const aSeg = (t: string) => t.split(':').map(Number).reduce((a, n) => a * 60 + n, 0);
const palabras = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(Boolean);

function revisar(id: string): string[] {
  const e: string[] = [];
  const ruta = `fichas-borrador/${id}.json`;
  if (!existsSync(ruta)) return ['no existe'];
  let j: any;
  try { j = JSON.parse(readFileSync(ruta, 'utf8')); } catch (err) { return [`JSON inválido: ${(err as Error).message}`]; }
  const meta = JSON.parse(readFileSync(`metadatos/${id}.json`, 'utf8'));
  const dur = meta.duration ?? (meta.duracion_min ? meta.duracion_min * 60 : Infinity);
  if (j.video?.id !== id) e.push('video.id no coincide');
  if (j.video?.titulo !== (meta.title ?? meta.titulo)) e.push(`título distinto del de metadatos ("${meta.title ?? meta.titulo}")`);
  if (!FAMILIAS.has(j.familia)) e.push(`familia desconocida: ${j.familia}`);
  if (!Array.isArray(j.conceptos) || j.conceptos.length === 0) return [...e, 'sin conceptos'];

  // N-gramas de 8 palabras de la transcripción para detectar frases copiadas
  const trans = palabras(readFileSync(`transcripciones/${id}.txt`, 'utf8').replace(/\[\d+:\d+(:\d+)?\]/g, ' '));
  const ngramas = new Set<string>();
  for (let i = 0; i + 8 <= trans.length; i++) ngramas.add(trans.slice(i, i + 8).join(' '));

  for (const c of j.conceptos) {
    const pre = `[${c.id}]`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id ?? '') || /^concepto-\d+$/.test(c.id)) e.push(`${pre} id no válido`);
    const textos = [c.titulo, c.resumen, c.desarrollo, ...(c.puntos_clave ?? []), c.visualizacion?.idea, c.visualizacion?.interaccion, c.cita_video?.que_cuenta];
    if (textos.some((t) => typeof t === 'string' && RELLENO.test(t.trim()))) e.push(`${pre} texto de relleno`);
    if ((c.desarrollo ?? '').length < 500) e.push(`${pre} desarrollo demasiado corto (${(c.desarrollo ?? '').length} car.)`);
    if ((c.puntos_clave ?? []).length < 3) e.push(`${pre} menos de 3 puntos clave`);
    const ini = c.cita_video?.inicio ?? '';
    if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(ini)) e.push(`${pre} inicio mal formado: ${ini}`);
    else {
      const s = aSeg(ini);
      if (s > dur) e.push(`${pre} inicio ${ini} pasa de la duración del vídeo`);
      if (!c.cita_video.url?.endsWith(`&t=${s}s`)) e.push(`${pre} url sin &t=${s}s`);
    }
    if (!['svg', 'canvas', '3d'].includes(c.visualizacion?.tecnica)) e.push(`${pre} técnica de visualización no válida`);
    const p = palabras([c.resumen, c.desarrollo, ...(c.puntos_clave ?? [])].join(' '));
    let copias = 0;
    for (let i = 0; i + 8 <= p.length; i++) if (ngramas.has(p.slice(i, i + 8).join(' '))) copias++;
    if (copias > 0) e.push(`${pre} ${copias} fragmentos de 8 palabras copiados de la transcripción`);
  }
  if (j.conceptos.length > 1 && j.conceptos.every((c: any) => c.cita_video?.inicio === j.conceptos[0].cita_video?.inicio)) e.push('todos los conceptos con el mismo minuto');
  return e;
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync('fichas-borrador').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
let mal = 0;
for (const id of ids) {
  const e = revisar(id);
  if (e.length) { mal++; console.log(`✗ ${id}\n   ${e.join('\n   ')}`); }
}
console.log(`\n${ids.length - mal}/${ids.length} fichas correctas`);
process.exit(mal ? 1 : 0);

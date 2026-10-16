#!/usr/bin/env node
/**
 * Compone content/es/conceptos/<id>.json.
 *
 * El TEXTO de cada concepto (símbolo, sinónimos, resumen, desarrollo o bloques, puntos clave, matices y
 * encargo de la máquina) se escribe a mano en fuentes/redaccion/<id>.json, a partir de las fichas
 * de origen y absorbidas. Lo ESTRUCTURAL —familia, orden, tramo de vídeo, capítulos, vídeos donde
 * también aparece, relacionados— sale de fuentes/catalogo.json y no se reescribe: copiar una URL o
 * un minuto a mano es la manera de equivocarse sin que nadie lo note.
 *
 * BLOQUES (fase 2). Si la redacción trae `idea`, el concepto sale con los bloques (idea, analogia, pasos,
 * ejemplo, error_tipico, cuando, detalles) y SIN `desarrollo`: el renderizador usa los bloques si existen.
 * El `desarrollo` original se queda en fuentes/redaccion como línea base de scripts/validar-cobertura.mjs,
 * que comprueba que no se haya perdido nada al reformatear; `omitido` lista lo que se deja fuera a propósito.
 *
 * Comprueba además que la redacción no copia: ninguna secuencia de 8 palabras de las transcripciones
 * de sus vídeos puede aparecer en el resumen, el desarrollo ni los puntos clave.
 *
 *   node scripts/componer-conceptos.mjs          # compone todo lo redactado y lista lo que falta
 *   node scripts/componer-conceptos.mjs --todos  # además falla si falta alguno de los 86
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => JSON.parse(readFileSync(join(RAIZ, r), 'utf8').replace(/^﻿/, ''));
const catalogo = leer('fuentes/catalogo.json');
const salida = join(RAIZ, 'content/es/conceptos');
mkdirSync(salida, { recursive: true });

const palabras = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(Boolean);
const aSeg = (t) => t.split(':').map(Number).reduce((a, n) => a * 60 + n, 0);
const cacheNgramas = new Map();
const ngramasDe = (video) => {
  if (!cacheNgramas.has(video)) {
    const ruta = join(RAIZ, `fuentes/transcripciones/${video}.txt`);
    const set = new Set();
    if (existsSync(ruta)) {
      const p = palabras(readFileSync(ruta, 'utf8').replace(/\[\d+:\d+(:\d+)?\]/g, ' '));
      for (let i = 0; i + 8 <= p.length; i++) set.add(p.slice(i, i + 8).join(' '));
    }
    cacheNgramas.set(video, set);
  }
  return cacheNgramas.get(video);
};

const BLOQUES = ['idea', 'analogia', 'pasos', 'ejemplo', 'error_tipico', 'cuando', 'detalles'];
const CAMPOS = ['titulo', 'simbolo', 'sinonimos', 'resumen', 'desarrollo', 'puntos_clave', 'matices', 'maquina', 'omitido', ...BLOQUES];

/** Todo el texto de un valor, para vigilar que no se copia de la transcripción. El código no cuenta. */
const textos = (v) => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(textos)
  : v && typeof v === 'object' ? Object.entries(v).filter(([k]) => k !== 'codigo').flatMap(([, x]) => textos(x)) : [];
const familias = new Map();
const faltan = [];
let hechos = 0;
let mal = 0;

for (const c of catalogo.conceptos) {
  const orden = (familias.get(c.familia) ?? 0) + 1;
  familias.set(c.familia, orden);
  const ruta = `fuentes/redaccion/${c.id}.json`;
  if (!existsSync(join(RAIZ, ruta))) { faltan.push(c.id); continue; }
  const r = leer(ruta);
  const extra = Object.keys(r).filter((k) => !CAMPOS.includes(k));
  if (extra.length) { console.error(`✗ ${c.id}: campos que no son de redacción: ${extra.join(', ')}`); mal++; continue; }

  const videos = [...new Set([...c.fichas_origen, ...c.absorbe].map((o) => o.video))];
  const principal = c.cita_principal;
  const tambien = videos.filter((v) => v !== principal.video).map((v) => ({
    id: v,
    titulo: leer(`fuentes/fichas-borrador/${v}.json`).video.titulo,
  }));
  const meta = leer(`fuentes/metadatos/${principal.video}.json`);
  const capitulos = (meta.chapters ?? []).map((k) => ({ inicio: Math.round(k.start ?? k.start_time), titulo: k.title.replace(/\s*BETTATECH\s*$/i, '') }));
  const segundos = aSeg(principal.minuto);

  const ngr = new Set(videos.flatMap((v) => [...ngramasDe(v)]));
  const conBloques = r.idea !== undefined;
  const p = palabras([r.resumen, r.desarrollo, ...(r.puntos_clave ?? []), ...BLOQUES.flatMap((b) => textos(r[b]))].filter(Boolean).join(' '));
  let copias = 0;
  let ejemplo = '';
  for (let i = 0; i + 8 <= p.length; i++) if (ngr.has(p.slice(i, i + 8).join(' '))) { copias++; ejemplo ||= p.slice(i, i + 8).join(' '); }
  if (copias) { console.error(`✗ ${c.id}: ${copias} fragmentos de 8 palabras copiados de la transcripción (p. ej. «${ejemplo}»)`); mal++; continue; }

  const concepto = {
    id: c.id,
    familia_id: c.familia,
    orden,
    simbolo: r.simbolo,
    titulo: r.titulo ?? c.titulo,
    ...(r.sinonimos?.length ? { sinonimos: r.sinonimos } : {}),
    resumen: r.resumen,
    ...(conBloques ? Object.fromEntries(BLOQUES.filter((b) => r[b] !== undefined).map((b) => [b, r[b]])) : { desarrollo: r.desarrollo }),
    puntos_clave: r.puntos_clave,
    ...(r.matices?.length ? { matices: r.matices } : {}),
    video: {
      id: principal.video,
      titulo: principal.titulo_video,
      inicio: principal.minuto,
      segundos,
      url: principal.url,
      que_cuenta: principal.que_cuenta,
      ...(capitulos.length ? { capitulos } : {}),
    },
    ...(tambien.length ? { tambien_en: tambien } : {}),
    relacionados: c.relacionados,
    maquina: r.maquina,
  };
  writeFileSync(join(salida, `${c.id}.json`), JSON.stringify(concepto, null, 2) + '\n');
  hechos++;
}

console.log(`${hechos} conceptos compuestos; ${faltan.length} sin redactar${mal ? `; ${mal} con errores` : ''}.`);
if (process.argv.includes('--todos') && faltan.length) { console.error(`Faltan: ${faltan.join(', ')}`); process.exit(1); }
if (mal) process.exit(1);

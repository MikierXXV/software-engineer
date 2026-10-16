#!/usr/bin/env node
/**
 * Compone content/indices/<idioma>.json: la versión LIGERA del catálogo que carga la portada.
 *
 * POR QUÉ EXISTE. Los 86 conceptos con su desarrollo, puntos clave y capítulos pesaban 430 kB dentro
 * del JavaScript inicial, y la portada solo necesita título, símbolo, resumen y el enlace al vídeo. La ficha
 * completa se pide al abrir un concepto (import dinámico), y la máquina, igual. Este índice es lo que
 * se queda en el paquete inicial y lo que lee el buscador ⌘K.
 *
 * Además apunta el TIPO de cada máquina (lo que alimenta el filtro «tipo de máquina» de la Tabla),
 * que sale de content/es/maquinas/<id>.json: es lo mismo en todos los idiomas, así que se lee del
 * español y no se duplica.
 *
 *   node scripts/componer-indices.mjs
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => JSON.parse(readFileSync(join(RAIZ, r), 'utf8').replace(/^﻿/, ''));
const contenido = join(RAIZ, 'content');

const tipoDe = (id) => {
  const ruta = `content/es/maquinas/${id}.json`;
  return existsSync(join(RAIZ, ruta)) ? leer(ruta).tipo ?? null : null;
};

let hechos = 0;
for (const idioma of readdirSync(contenido).filter((d) => d !== 'indices')) {
  const dir = join(contenido, idioma, 'conceptos');
  if (!existsSync(dir)) continue;
  const conceptos = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => leer(`content/${idioma}/conceptos/${f}`)).map((c) => ({
    id: c.id,
    familia_id: c.familia_id,
    orden: c.orden,
    simbolo: c.simbolo,
    titulo: c.titulo,
    ...(c.sinonimos?.length ? { sinonimos: c.sinonimos } : {}),
    resumen: c.resumen,
    video: { url: c.video.url },
    tipo: tipoDe(c.id),
  })).sort((a, b) => a.familia_id.localeCompare(b.familia_id) || a.orden - b.orden);
  mkdirSync(join(contenido, 'indices'), { recursive: true });
  writeFileSync(join(contenido, 'indices', `${idioma}.json`), JSON.stringify({ conceptos }) + '\n');
  hechos += conceptos.length;
  console.log(`✓ content/indices/${idioma}.json (${conceptos.length} conceptos)`);
}
if (!hechos) { console.error('✗ No hay conceptos que indexar.'); process.exit(1); }

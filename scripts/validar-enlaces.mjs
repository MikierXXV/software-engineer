#!/usr/bin/env node
/**
 * Comprueba los enlaces entre conceptos que el validador genérico no sigue (listas de ids):
 * `relacionados` de cada concepto y `conceptos` de cada ruta. Un id mal escrito aquí no rompe el
 * build: deja un enlace que no lleva a ninguna parte, y por eso se vigila.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const reglas = JSON.parse(readFileSync(join(RAIZ, 'content/reglas.json'), 'utf8'));
const errores = [];
for (const idioma of reglas.idiomas) {
  const dir = join(RAIZ, 'content', idioma, 'conceptos');
  const conceptos = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
    : [];
  const ids = new Set(conceptos.map((c) => c.id));
  for (const c of conceptos) {
    for (const r of c.relacionados ?? []) {
      if (!ids.has(r)) errores.push(`[${idioma}] ${c.id}: relacionado "${r}" no existe`);
      if (r === c.id) errores.push(`[${idioma}] ${c.id}: se relaciona consigo mismo`);
    }
  }
  const rutas = JSON.parse(readFileSync(join(RAIZ, 'content', idioma, 'rutas.json'), 'utf8')).rutas;
  for (const ruta of rutas) {
    for (const id of ruta.conceptos) if (!ids.has(id)) errores.push(`[${idioma}] ruta ${ruta.id}: concepto "${id}" no existe`);
    if (new Set(ruta.conceptos).size !== ruta.conceptos.length) errores.push(`[${idioma}] ruta ${ruta.id}: concepto repetido`);
  }
}
if (errores.length) { console.error(errores.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
console.log('✓ enlaces entre conceptos y rutas correctos.');

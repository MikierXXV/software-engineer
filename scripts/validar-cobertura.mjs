#!/usr/bin/env node
/**
 * Que al pasar un concepto de «tres párrafos» a bloques no se haya perdido nada.
 *
 *   node scripts/validar-cobertura.mjs
 *
 * REGLA DE FONDO: cada afirmación del texto original aparece en algún bloque nuevo, o se ha dejado
 * fuera a propósito y consta. Lo que sí se puede comprobar con un guion son los términos duros:
 *
 *   · cifras            (0, 1, 2…)
 *   · nombres propios   (Redis, Angular, RxJS, LIFO…): palabras con mayúscula que no abren frase
 *   · identificadores   (`pop`, getUltimoVideo, mi_variable, f())
 *
 * Todo término de `desarrollo` tiene que salir en el texto nuevo (bloques, puntos clave o matices) o
 * estar en `omitido: [{ "termino": "…", "motivo": "…" }]` de fuentes/redaccion/<id>.json. El motivo
 * es obligatorio —un «omitido» sin porqué es una pérdida disfrazada— y un término que ya aparece no
 * puede seguir en la lista: una lista de excepciones que nadie limpia acaba aprobándolo todo.
 *
 * LO QUE NO COMPRUEBA: el sentido. Un matiz dicho con otras palabras puede perderse sin que salte
 * nada; para eso están el revisor de rigor y la muestra que lee una persona. El `desarrollo` se
 * queda en la redacción precisamente como línea base de esta comprobación (el compositor no lo
 * copia al contenido de un concepto con bloques).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(RAIZ, 'fuentes', 'redaccion');
const BLOQUES = ['idea', 'analogia', 'pasos', 'ejemplo', 'error_tipico', 'cuando', 'detalles'];

const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Todo el texto de un valor, incluido el código: un identificador puede salir en un ejemplo. */
const textos = (v) => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(textos)
  : v && typeof v === 'object' ? Object.values(v).flatMap(textos) : [];

const MAYUS = 'A-ZÁÉÍÓÚÑÜ';
const LETRA = 'A-Za-zÁÉÍÓÚÑÜáéíóúñü';

/** Los términos duros de un texto, cada uno con la forma en que se escribe en él. */
function terminos(desarrollo) {
  const salida = new Map(); // clave normalizada → { texto, tipo }
  const anotar = (texto, tipo) => { const k = normalizar(texto); if (!salida.has(k)) salida.set(k, { texto, tipo }); };

  for (const m of desarrollo.matchAll(/`([^`]+)`/g)) anotar(m[1], 'identificador');
  for (const m of desarrollo.matchAll(/\b\d+(?:[.,]\d+)?\b/g)) anotar(m[0], 'cifra');

  // Una palabra abre frase si va al principio del texto o tras punto, interrogación, exclamación, dos
  // puntos, salto de párrafo o apertura de paréntesis/comillas. Esas mayúsculas no delatan nada.
  const palabra = new RegExp(`[${LETRA}][${LETRA}0-9]*`, 'g');
  for (const m of desarrollo.matchAll(palabra)) {
    const w = m[0];
    const antes = desarrollo.slice(0, m.index).replace(/[\s(«"“¿¡]+$/, '');
    const abreFrase = antes === '' || /[.!?:]$/.test(antes);
    const siglaOMixta = /^[A-ZÁÉÍÓÚÑ]{2,}$/.test(w) || /[a-záéíóúñ][A-ZÁÉÍÓÚÑ]/.test(w);
    if (siglaOMixta) { anotar(w, /[a-z][A-Z]/.test(w) && !new RegExp(`^[${MAYUS}]`).test(w) ? 'identificador' : 'nombre propio'); continue; }
    if (!abreFrase && new RegExp(`^[${MAYUS}]`).test(w)) anotar(w, 'nombre propio');
  }
  // Identificadores sin comillas: camelCase, snake_case o llamadas f().
  for (const m of desarrollo.matchAll(/\b[a-z]+(?:[A-Z][a-z0-9]*)+\b|\b[a-z]+(?:_[a-z0-9]+)+\b|\b\w+\(\)/g)) anotar(m[0], 'identificador');
  return [...salida.values()];
}

let comprobados = 0;
let terminosVistos = 0;
const fallos = [];

for (const f of readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
  const id = f.replace(/\.json$/, '');
  const r = JSON.parse(readFileSync(join(DIR, f), 'utf8').replace(/^﻿/, ''));
  if (r.idea === undefined) continue; // Sin bloques no hay nada que cubrir: el desarrollo SON los textos.
  comprobados += 1;
  const mal = (msg) => fallos.push(`${id}: ${msg}`);

  if (typeof r.desarrollo !== 'string' || !r.desarrollo.trim()) {
    mal('tiene bloques pero no conserva el `desarrollo` original, así que no hay con qué comparar. Se queda en fuentes/redaccion aunque el contenido no lo lleve.');
    continue;
  }
  if (!Array.isArray(r.omitido)) { mal('falta `omitido` (puede ser una lista vacía)'); continue; }

  const nuevo = normalizar([r.resumen, ...BLOQUES.flatMap((b) => textos(r[b])), ...(r.puntos_clave ?? []), ...(r.matices ?? [])]
    .join(' ').replace(/[*`]/g, ''));
  const aparece = (t) => new RegExp(`(?<![a-z0-9])${normalizar(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`).test(nuevo);

  const omitidos = new Map();
  for (const [i, o] of r.omitido.entries()) {
    if (!o || typeof o.termino !== 'string' || !o.termino.trim()) { mal(`omitido[${i}] sin "termino"`); continue; }
    if (typeof o.motivo !== 'string' || o.motivo.trim().length < 10) mal(`omitido "${o.termino}": falta el motivo (al menos una frase que diga por qué se deja fuera)`);
    omitidos.set(normalizar(o.termino), o);
  }

  const delOriginal = terminos(r.desarrollo);
  terminosVistos += delOriginal.length;
  const claves = new Set(delOriginal.map((t) => normalizar(t.texto)));
  for (const t of delOriginal) {
    const k = normalizar(t.texto);
    if (aparece(t.texto)) {
      if (omitidos.has(k)) mal(`«${t.texto}» está en "omitido" pero SÍ aparece en los bloques: quítalo de la lista`);
    } else if (!omitidos.has(k)) {
      mal(`${t.tipo} «${t.texto}» del desarrollo original no aparece en ningún bloque ni consta en "omitido"`);
    }
  }
  for (const [k, o] of omitidos) {
    if (!claves.has(k)) mal(`«${o.termino}» está en "omitido" pero no es un término del desarrollo original`);
  }
}

if (fallos.length) {
  console.error(`\nCobertura: ${fallos.length} problema(s) en ${comprobados} concepto(s) con bloques:\n`);
  for (const x of fallos) console.error(`  ✗ ${x}`);
  console.error('\nSi el término falta de verdad, ponlo en el bloque que corresponda. Si se deja fuera a propósito, a "omitido" con su motivo.\n');
  process.exit(1);
}
console.log(`✓ Cobertura: ${terminosVistos} términos del desarrollo original en ${comprobados} concepto(s) con bloques, todos presentes u omitidos con motivo.`);

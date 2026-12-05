#!/usr/bin/env node
/**
 * Comprueba content/reels.json antes de publicar: solo reels aprobados, ficheros presentes, peso
 * dentro de presupuesto y sin menciones ni minutos que la interfaz no debe enseñar.
 *
 * `REELS_SIN_APROBAR=1` convierte en aviso la falta de aprobación, para probar en local tras
 * `npm run importar-reels -- --todos`. CI no la define.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => JSON.parse(readFileSync(join(RAIZ, ruta), 'utf8'));
const MB = 1024 * 1024;

const { reels } = leer('content/reels.json');
const { aprobados, carpetas } = leer('fuentes/reels.json');
const presupuestos = leer('presupuestos.json');
const conceptos = new Set(leer('content/indices/es.json').conceptos.map((c) => c.id));
const errores = [];
const avisos = [];
const sinAprobar = process.env.REELS_SIN_APROBAR === '1' ? avisos : errores;

for (const id of Object.keys(carpetas)) if (!conceptos.has(id)) errores.push(`fuentes/reels.json: no existe el concepto "${id}"`);
for (const id of aprobados) {
  if (!carpetas[id]) errores.push(`aprobado "${id}" sin carpeta en fuentes/reels.json`);
  if (!reels.some((r) => r.concepto === id)) errores.push(`"${id}" está aprobado pero no importado: npm run importar-reels`);
}

const vistos = new Set();
const referidos = new Set();
let total = 0;
for (const r of reels) {
  const de = `reels.json → ${r.concepto}`;
  if (!conceptos.has(r.concepto)) errores.push(`${de}: el concepto no existe`);
  if (!aprobados.includes(r.concepto)) sinAprobar.push(`${de}: no está aprobado en fuentes/reels.json`);
  if (vistos.has(r.concepto)) errores.push(`${de}: repetido`);
  vistos.add(r.concepto);
  if (!r.titulo || !r.transcripcion?.length || !r.a) errores.push(`${de}: faltan título, transcripción o versión principal`);
  for (const v of [r.a, r.b].filter(Boolean)) {
    for (const campo of ['video', 'poster', 'miniatura']) {
      referidos.add(v[campo]);
      if (!existsSync(join(RAIZ, 'public', v[campo]))) errores.push(`${de}: falta public/${v[campo]}`);
    }
    if (!v.descripcion) errores.push(`${de}: ${v.video} sin descripción`);
    const ruta = join(RAIZ, 'public', v.video);
    if (!existsSync(ruta)) continue;
    const bytes = statSync(ruta).size;
    total += bytes;
    if (bytes > presupuestos.reels_video_mb * MB) errores.push(`${de}: ${v.video} pesa ${(bytes / MB).toFixed(1)} MB`);
  }
  const textos = [r.titulo, ...(r.transcripcion ?? []), r.a?.descripcion ?? '', r.b?.descripcion ?? ''].join(' ');
  if (/bettatech/i.test(textos)) errores.push(`${de}: un texto menciona BettaTech`);
  if (/\b\d{1,2}:\d{2}\b/.test(textos)) errores.push(`${de}: un texto enseña un minuto`);
}

// Un MP4 suelto en public/reels/ se publicaría aunque nadie lo enseñe.
const carpeta = join(RAIZ, 'public', 'reels');
if (existsSync(carpeta)) {
  for (const f of readdirSync(carpeta)) if (!referidos.has(`reels/${f}`)) errores.push(`public/reels/${f} no está en el manifiesto`);
}
if (total > presupuestos.reels_total_mb * MB) {
  errores.push(`los reels pesan ${(total / MB).toFixed(1)} MB y el presupuesto es ${presupuestos.reels_total_mb}`);
}

for (const a of avisos) console.log(`  · ${a}`);
if (errores.length) {
  console.error(`\nReels NO válidos:`);
  for (const e of errores) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(`\n✓ Reels: ${reels.length} publicables, ${(total / MB).toFixed(1)} MB de vídeo.\n`);

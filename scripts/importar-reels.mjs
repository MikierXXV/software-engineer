#!/usr/bin/env node
/**
 * Importa los reels APROBADOS de `videos-cortos`: los transcodifica a una versión ligera para web,
 * genera sus pósters y escribe `content/reels.json`. Port del importador de mentalista.
 *
 * Qué entra lo dice `fuentes/reels.json` (`aprobados`). Lo que no está en esa lista se RETIRA de
 * public/reels/ y del manifiesto. Las transcodificaciones se guardan en `.cache/reels/` (fuera de
 * git): aprobar, retirar o reimportar sin cambios no vuelve a codificar nada.
 *
 *   npm run importar-reels                 # los aprobados
 *   npm run importar-reels -- --todos      # todos, SOLO para probar en local (validar lo rechaza)
 *   npm run importar-reels -- --forzar     # vuelve a transcodificar
 *   REELS_ORIGEN=D:/otra/carpeta npm run importar-reels
 *
 * Necesita `ffmpeg` y `ffprobe`; por eso no forma parte de `validar` ni de CI.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = process.env.REELS_ORIGEN ?? 'C:/Users/migue/videos-cortos/reel/reels';
const CACHE = join(RAIZ, '.cache', 'reels');
const DESTINO = join(RAIZ, 'public', 'reels');
const MANIFIESTO = join(RAIZ, 'content', 'reels.json');
const FORZAR = process.argv.includes('--forzar');
const TODOS = process.argv.includes('--todos');

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
const PRESUPUESTOS = leerJson(join(RAIZ, 'presupuestos.json'));
/** Tope por vídeo. El bitrate se calcula a partir de la duración para no pasarlo. */
const PRESUPUESTO_BYTES = PRESUPUESTOS.reels_video_mb * 1024 * 1024;
const AUDIO_KBPS = 96;
const VIDEO_KBPS_MAX = 1800;

const ffmpeg = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });

function duracion(ruta) {
  const salida = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta]).toString();
  return Number.parseFloat(salida);
}

/** Quita emojis, marcas de markdown y espacios sobrantes. */
const limpiar = (texto) => texto
  .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{20E3}]/gu, '')
  .replace(/\*\*?|`/g, '')
  .replace(/\s+/g, ' ')
  .trim();

/** Primer párrafo que sigue a un rótulo en negrita de post.md, o el texto de una línea «Rótulo: …». */
function apartado(post, rotulo) {
  const lineas = post.split(/\r?\n/);
  const inicio = lineas.findIndex((l) => l.startsWith('**') && l.toLowerCase().includes(rotulo));
  if (inicio < 0) {
    const enLinea = lineas.find((l) => l.toLowerCase().startsWith(`${rotulo}:`));
    return enLinea ? limpiar(enLinea.slice(rotulo.length + 1)) : '';
  }
  const parrafo = [];
  for (const linea of lineas.slice(inicio + 1)) {
    if (!linea.trim()) {
      if (parrafo.length) break;
      continue;
    }
    if (linea.startsWith('**')) break;
    parrafo.push(linea);
  }
  return limpiar(parrafo.join(' '));
}

function transcodificar(mp4, destino, segundos) {
  const totalKbps = (PRESUPUESTO_BYTES * 8) / 1000 / segundos;
  // 5 % de margen para el contenedor y las variaciones del codificador.
  const videoKbps = Math.min(VIDEO_KBPS_MAX, Math.floor(totalKbps * 0.95 - AUDIO_KBPS));
  ffmpeg([
    '-i', mp4,
    '-vf', 'scale=720:1280:flags=lanczos,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high',
    // Dos hilos: la máquina comparte memoria con los renders de videos-cortos.
    '-threads', process.env.VIDEOS_FFMPEG_HILOS || '2',
    '-crf', '23', '-maxrate', `${videoKbps}k`, '-bufsize', `${videoKbps * 2}k`,
    '-c:a', 'aac', '-b:a', `${AUDIO_KBPS}k`, '-ac', '2',
    // El índice al principio: el navegador empieza a reproducir sin descargarlo entero.
    '-movflags', '+faststart',
    destino,
  ]);
}

const poster = (png, destino, ancho, calidad) =>
  ffmpeg(['-i', png, '-vf', `scale=${ancho}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', String(calidad), destino]);

/** Transcodifica (o reutiliza de la caché) una versión y la deja en public/reels/. */
function importar(carpeta, nombre, resumen) {
  const dir = join(ORIGEN, carpeta);
  const mp4 = join(dir, 'salida', `${carpeta}.mp4`);
  const png = join(dir, 'salida', `${carpeta}-portada.png`);
  if (![mp4, png, join(dir, 'post.md'), join(dir, 'guion.json')].every((r) => existsSync(r))) {
    resumen.pendientes.push(carpeta);
    return null;
  }

  // Huella del origen: tamaño y fecha del mp4 y de la portada.
  const huella = [mp4, png].map((r) => {
    const s = statSync(r);
    return `${s.size}-${Math.round(s.mtimeMs)}`;
  }).join('|');
  const ficheros = [`${nombre}.mp4`, `${nombre}.webp`, `${nombre}-mini.webp`];
  const marca = join(CACHE, `${nombre}.huella`);
  const enCache = existsSync(marca) && readFileSync(marca, 'utf8') === huella
    && ficheros.every((f) => existsSync(join(CACHE, f)));

  const segundos = duracion(mp4);
  if (FORZAR || !enCache) {
    process.stdout.write(`· ${carpeta} → ${nombre} (${segundos.toFixed(1)} s)… `);
    const temporal = join(CACHE, `${nombre}.tmp.mp4`);
    transcodificar(mp4, temporal, segundos);
    renameSync(temporal, join(CACHE, ficheros[0]));
    poster(png, join(CACHE, ficheros[1]), 720, 80);
    poster(png, join(CACHE, ficheros[2]), 360, 75);
    writeFileSync(marca, huella);
    console.log(`${(statSync(join(CACHE, ficheros[0])).size / 1024 / 1024).toFixed(1)} MB`);
    resumen.codificados += 1;
  } else {
    resumen.iguales += 1;
  }
  for (const f of ficheros) copyFileSync(join(CACHE, f), join(DESTINO, f));

  const guion = leerJson(join(dir, 'guion.json'));
  return {
    titulo: limpiar(String(guion.portada ?? '').replaceAll('|', ' ')),
    transcripcion: (guion.frases ?? []).map((f) => limpiar(f.texto ?? '')).filter(Boolean),
    version: {
      video: `reels/${ficheros[0]}`,
      poster: `reels/${ficheros[1]}`,
      miniatura: `reels/${ficheros[2]}`,
      duracion: Math.round(segundos),
      bytes: statSync(join(DESTINO, ficheros[0])).size,
      descripcion: apartado(readFileSync(join(dir, 'post.md'), 'utf8'), 'alt text'),
      huella,
    },
  };
}

const { aprobados, carpetas } = leerJson(join(RAIZ, 'fuentes', 'reels.json'));
const desconocidos = aprobados.filter((id) => !carpetas[id]);
if (desconocidos.length) {
  console.error(`✗ fuentes/reels.json aprueba conceptos sin carpeta: ${desconocidos.join(', ')}`);
  process.exit(1);
}
mkdirSync(CACHE, { recursive: true });
mkdirSync(DESTINO, { recursive: true });

const reels = [];
const resumen = { codificados: 0, iguales: 0, pendientes: [] };
for (const concepto of TODOS ? Object.keys(carpetas) : aprobados) {
  const a = importar(carpetas[concepto], concepto, resumen);
  if (!a) continue; // sin la versión principal no hay reel
  const b = importar(`${carpetas[concepto]}-juego`, `${concepto}-juego`, resumen);
  reels.push({ concepto, titulo: a.titulo, transcripcion: a.transcripcion, a: a.version, ...(b ? { b: b.version } : {}) });
}

// Lo que ya no está en la lista no se publica.
const vivos = new Set(reels.flatMap((r) => [r.a, r.b].filter(Boolean).flatMap((v) => [v.video, v.poster, v.miniatura])));
for (const f of readdirSync(DESTINO)) if (!vivos.has(`reels/${f}`)) rmSync(join(DESTINO, f));

writeFileSync(
  MANIFIESTO,
  `${JSON.stringify({ nota: 'Generado por scripts/importar-reels.mjs; no se edita a mano.', reels }, null, 2)}\n`,
);

const mb = reels.flatMap((r) => [r.a, r.b].filter(Boolean)).reduce((s, v) => s + v.bytes, 0) / 1024 / 1024;
console.log(
  `\n✓ ${reels.length} reels en content/reels.json · ${mb.toFixed(1)} MB de vídeo · codificados: ${resumen.codificados} · iguales: ${resumen.iguales}` +
    (resumen.pendientes.length ? `\n  No disponibles: ${resumen.pendientes.join(', ')}` : '') +
    (TODOS ? '\n  ⚠ Con --todos hay reels sin aprobar: antes de subir nada, `npm run importar-reels`.' : ''),
);

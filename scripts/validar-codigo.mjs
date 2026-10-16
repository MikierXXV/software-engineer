#!/usr/bin/env node
/**
 * Compila con tsc el código ilustrativo de los conceptos.
 *
 *   node scripts/validar-codigo.mjs
 *
 * POR QUÉ. El código de un ejemplo (`ejemplo.tipo = "codigo"`) no sale del vídeo: lo escribe quien
 * redacta, y un fragmento con un error sutil —un método que no existe, un tipo que no cuadra— es
 * justo el tipo de fallo que un lector aprende como si fuera cierto. Por eso se enseña con un aviso
 * y por eso se compila antes de publicar.
 *
 * CÓMO. Cada variante es un programa independiente: se vuelca a un módulo propio en un directorio
 * temporal y se compila en estricto (los mismos ajustes que el resto del sitio, salvo que no
 * necesita Vite). Si una variante «continúa» a otra con un «…igual que antes…», no compila sola:
 * hay que escribirla entera. Es más larga, pero el lector puede copiarla y funciona.
 *
 * Recorre content/<idioma>/conceptos, así que cubre también las traducciones: un comentario
 * traducido a medias que rompe una cadena sería un error de verdad.
 */
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const reglas = JSON.parse(readFileSync(join(RAIZ, 'content', 'reglas.json'), 'utf8'));
const tsc = join(RAIZ, 'node_modules', 'typescript', 'bin', 'tsc');
if (!existsSync(tsc)) { console.error('✗ No encuentro TypeScript en node_modules (¿falta npm install?).'); process.exit(1); }

const temporal = mkdtempSync(join(tmpdir(), 'codigo-ilustrativo-'));
const piezas = new Map(); // fichero temporal → "idioma/concepto · variante"
try {
  for (const idioma of reglas.idiomas ?? ['es']) {
    const dir = join(RAIZ, 'content', idioma, 'conceptos');
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
      const c = JSON.parse(readFileSync(join(dir, f), 'utf8').replace(/^﻿/, ''));
      if (c.ejemplo?.tipo !== 'codigo') continue;
      for (const [i, v] of c.ejemplo.variantes.entries()) {
        const nombre = `${idioma}__${c.id}__${i}.ts`;
        mkdirSync(temporal, { recursive: true });
        // `export {}` convierte el fichero en módulo: sus declaraciones no chocan con las de otro.
        writeFileSync(join(temporal, nombre), `${v.codigo}\n\nexport {}\n`);
        piezas.set(nombre, `${idioma}/${c.id} · «${v.etiqueta}»`);
      }
    }
  }

  if (!piezas.size) { console.log('✓ Código ilustrativo: ningún concepto lo usa todavía.'); process.exit(0); }

  const r = spawnSync(process.execPath, [tsc, '--noEmit', '--strict', '--target', 'ES2022', '--module', 'ESNext',
    '--moduleResolution', 'bundler', '--lib', 'ES2022,DOM', '--skipLibCheck', '--pretty', 'false',
    ...[...piezas.keys()].map((n) => join(temporal, n))], { encoding: 'utf8', cwd: temporal });

  if (r.status !== 0) {
    console.error(`\nEl código ilustrativo no compila:\n`);
    for (const linea of (r.stdout + r.stderr).split(/\r?\n/).filter(Boolean)) {
      const m = linea.match(/^(?:.*[\\/])?([^\\/]+\.ts)\((\d+),(\d+)\): (.*)$/);
      console.error(m ? `  ✗ ${piezas.get(m[1]) ?? m[1]}, línea ${m[2]}: ${m[4]}` : `    ${linea}`);
    }
    console.error('\nArréglalo en fuentes/redaccion/<id>.json (y en content/en/conceptos a mano).\n');
    process.exit(1);
  }
  console.log(`✓ Código ilustrativo: ${piezas.size} fragmento(s) compilan con tsc en estricto.`);
} finally {
  rmSync(temporal, { recursive: true, force: true });
}

// Muestra, para uno o varios conceptos del catálogo, el material de partida para redactar su página:
// resumen, desarrollo, puntos clave y avisos de cada ficha de origen y absorbida.
// Uso: node fuentes/scripts/volcar-concepto.mjs <id|desde:hasta> …
import { readFileSync } from 'node:fs';
const cat = JSON.parse(readFileSync('fuentes/catalogo.json', 'utf8'));
const fichas = new Map();
const ficha = (v) => fichas.get(v) ?? (fichas.set(v, JSON.parse(readFileSync(`fuentes/fichas-borrador/${v}.json`, 'utf8'))), fichas.get(v));
let ids = process.argv.slice(2);
if (ids[0]?.includes(':')) {
  const [a, b] = ids[0].split(':').map(Number);
  ids = cat.conceptos.slice(a, b).map((c) => c.id);
}
for (const id of ids) {
  const c = cat.conceptos.find((x) => x.id === id);
  console.log(`\n######## ${c.id} · ${c.titulo} · ${c.familia} · cita ${c.cita_principal.titulo_video} ${c.cita_principal.minuto}`);
  console.log(`relacionados: ${c.relacionados.join(', ')}`);
  for (const [tipo, lista] of [['ORIGEN', c.fichas_origen], ['ABSORBIDO', c.absorbe]]) {
    for (const o of lista) {
      const f = ficha(o.video);
      const k = f.conceptos.find((x) => x.id === o.concepto_id);
      console.log(`\n--- ${tipo} [${o.video}] ${f.video.titulo} › ${k.titulo}\n${k.resumen}\n${k.desarrollo}\n* ${k.puntos_clave.join('\n* ')}`);
      if (k.avisos_rigor?.length) console.log(`AVISOS: ${k.avisos_rigor.join(' | ')}`);
      console.log(`VIS: ${k.visualizacion?.tecnica} · ${k.visualizacion?.idea}`);
    }
  }
}

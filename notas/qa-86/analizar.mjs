import { readFileSync } from 'node:fs';
const R = JSON.parse(readFileSync('notas/qa-86/resultados.json', 'utf8'));
const norm = (s) => (s ?? '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
const sh = (s) => { const w = norm(s).split(' '); const o = new Set(); for (let i = 0; i + 3 <= w.length; i++) o.add(w.slice(i, i + 3).join(' ')); return o; };
const sol = (a, b) => { const A = sh(a), B = sh(b); if (!A.size || !B.size) return 0; let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.min(A.size, B.size); };
const g = {}; const add = (k, r, extra = '') => ((g[k] ??= []).push(`${r.id} ${r.i}/${r.t}/${r.w} ${extra}`));
for (const r of R) {
  if (r.fallo) { add('FALLO carga', r, r.fallo); continue; }
  if (r.errs.length) add('consola', r, r.errs[0]);
  if (r.desborde > 0) add('desborde horizontal', r, r.desborde + 'px ' + r.fuera.join(','));
  else if (r.fuera.length) add('elementos fuera', r, r.fuera.join(','));
  if (r.vacios.length) add('bloques vacíos', r, r.vacios.join(','));
  if (r.sinMaquina) add('sin máquina', r);
  if (r.claves.length) add('claves sin traducir', r, r.claves.join(','));
  if (r.rotos.length) add('undefined/NaN', r, r.rotos.join(','));
  if (r.i === 'en' && r.ratioES > 0.3) add('español en EN', r, r.ratioES);
  if (r.i === 'es' && r.ratioES < 0.7) add('inglés en ES', r, r.ratioES);
  if (r.iconos.length || r.icoVacios) add('iconos sin pintar', r, r.iconos.join(',') + ' vacíos:' + r.icoVacios);
  if (r.sinNombre) add('botón/enlace sin nombre', r, r.sinNombre);
  if (r.minuto) add('minuto en cabecera', r);
  const par = [['idea~res', r.idea, r.res], ['idea~alt', r.idea, r.alt], ['res~alt', r.res, r.alt]];
  for (const [n, a, b] of par) { const s = sol(a, b); if (s > 0.35 || (a && norm(a) === norm(b))) add('repetido ' + n, r, s.toFixed(2)); }
  for (const c of r.cod) {
    if (c.derecha > r.w + 1 || c.barOver > 0) add('código fuera de caja', r, JSON.stringify(c));
    if (c.preOver > 0 && c.overflowX === 'visible') add('código desborda sin scroll', r, JSON.stringify(c));
  }
  for (const c of r.comp) {
    if (c.derecha > r.w + 1 || c.scrollOver > 0) add('tabla desborda', r, JSON.stringify(c));
    if (r.w === 390 && (c.celMin < 80 || c.fontMin < 12)) add('tabla ilegible 390', r, JSON.stringify(c));
  }
}
for (const [k, v] of Object.entries(g)) {
  const ids = [...new Set(v.map((x) => x.split(' ')[0]))];
  console.log(`\n## ${k}: ${v.length} casos, ${ids.length} conceptos`);
  console.log(v.slice(0, 8).join('\n'));
}
console.log('\ntotal', R.length, 'tablas', R.filter(r=>r.comp?.length&&r.w==390&&r.i=='es'&&r.t=='claro').length, 'con código', R.filter(r=>r.cod?.length&&r.w==390&&r.i=='es'&&r.t=='claro').length);

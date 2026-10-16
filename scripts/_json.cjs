// Ayudante de autoría (no forma parte del sitio): escribe JSON legible y compacto.
const fs = require('fs');
function fmt(v, ind = 0) {
  const s = JSON.stringify(v);
  if (s.length <= 120 || v === null || typeof v !== 'object') return s;
  const pad = ' '.repeat(ind + 2), fin = ' '.repeat(ind);
  if (Array.isArray(v)) return '[\n' + v.map((x) => pad + fmt(x, ind + 2)).join(',\n') + '\n' + fin + ']';
  return '{\n' + Object.entries(v).map(([k, x]) => pad + JSON.stringify(k) + ': ' + fmt(x, ind + 2)).join(',\n') + '\n' + fin + '}';
}
exports.leer = (id) => JSON.parse(fs.readFileSync(`content/es/maquinas/${id}.json`, 'utf8'));
exports.escribir = (id, o) => fs.writeFileSync(`content/es/maquinas/${id}.json`, fmt(o) + '\n');

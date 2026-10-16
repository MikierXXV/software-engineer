import { readFileSync } from 'node:fs';
const R = JSON.parse(readFileSync('notas/qa-86/resultados.json','utf8'));
const x = R.filter(r=>r.t==='claro'&&r.w===390);
console.log('sin idea', x.filter(r=>!r.idea).length, 'sin res', x.filter(r=>!r.res).length, 'sin alt', x.filter(r=>!r.alt).length);
const rs=x.filter(r=>r.i==='es').map(r=>r.ratioES), re=x.filter(r=>r.i==='en').map(r=>r.ratioES);
console.log('ES min',Math.min(...rs),'EN max',Math.max(...re));
console.log('secciones distintas', [...new Set(x.map(r=>r.secciones))].length);
const cnt={}; x.forEach(r=>r.secciones.split(',').forEach(s=>cnt[s]=(cnt[s]??0)+1)); console.log(cnt);
console.log('cod preOver>0 @390:', x.filter(r=>r.cod.some(c=>c.preOver>0)).map(r=>r.id+':'+r.i).length, 'overflowX', [...new Set(x.flatMap(r=>r.cod.map(c=>c.overflowX)))]);
console.log('comp ejemplo', JSON.stringify(x.find(r=>r.comp.length)?.comp), JSON.stringify(R.find(r=>r.w===1440&&r.comp.length)?.comp));
console.log('lienzo 390', [...new Set(x.map(r=>r.lienzo?.join('x')))].slice(0,12));
console.log('lienzo pequeño', x.filter(r=>r.lienzo&&r.lienzo[1]<150).map(r=>r.id));
console.log('idea longitud >180', x.filter(r=>r.idea.length>180).map(r=>r.id+':'+r.i+':'+r.idea.length));
// parecido 0.3-0.5

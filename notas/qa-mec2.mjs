import { chromium } from 'playwright';
const b=await chromium.launch(); const errs=[];
for(const [w,h] of [[1440,900],[390,844]]){const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage(); let cur=''; p.on('console',m=>{if(m.type()==='error')errs.push(w+' '+cur+' '+m.text().slice(0,80))});
 for(const [id,n] of [['arboles-heaps-y-tries',1],['arboles-heaps-y-tries',4],['decorator',3],['websockets-y-tiempo-real',3],['tabla-hash',4],['embeddings',1],['embeddings',3],['indexacion-geoespacial',1],['indexacion-geoespacial',3],['notacion-asintotica',1],['escalado-horizontal-y-balanceo',1],['cdn',3]]){cur=id;
  await p.goto('http://localhost:4174/#/c/'+id); await p.waitForTimeout(1800); for(let i=1;i<n;i++){await p.locator('#maquina button.btn',{hasText:/^\s*Paso\s*$/}).first().click().catch(()=>{});await p.waitForTimeout(400);}
  await p.locator('#maquina').screenshot({path:`notas/capturas-qa/mec/x-${id}-${w}-p${n}.png`}); }}
await b.close(); console.log(errs.join('\n')||'sin errores');

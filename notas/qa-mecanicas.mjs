import { chromium } from 'playwright'; import fs from 'node:fs';
const U='http://localhost:4174/', OUT='notas/capturas-qa/mec/'; fs.mkdirSync(OUT,{recursive:true});
const mec={}; for(const f of fs.readdirSync('content/es/maquinas')){const j=JSON.parse(fs.readFileSync('content/es/maquinas/'+f));(mec[j.mecanica]=mec[j.mecanica]||[]).push(f.slice(0,-5));}
const elegidos={diagrama:['observer','principios-solid','dom-y-dom-virtual','cqrs'],'traza-array':['busqueda-binaria'],'estructura-viva':['pilas-y-colas'],'simulador-de-carga':['cache'],'espacio-vectorial':['embeddings'],'curva-de-coste':['notacion-asintotica'],'recorrido-grafo':['grafos-bfs-y-dfs'],'indexacion-geoespacial':['indexacion-geoespacial'],'pila-y-tabla':['recursividad']};
const b=await chromium.launch(); const flags=[]; const errs=[];
for(const [w,h] of [[1440,900],[390,844]]){ const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage(); let cur='';
 p.on('console',m=>{if(m.type()==='error')errs.push(`${w} ${cur}: ${m.text().slice(0,90)}`)}); p.on('pageerror',e=>errs.push(`${w} ${cur}: PAGEERROR ${e.message}`));
 for(const [k,ids] of Object.entries(mec)) for(const id of ids){ cur=id; await p.goto(U+'#/c/'+id); await p.waitForTimeout(600);
  const total=await p.locator('.vis-pista button').count(); const lim=Math.min(total,12);
  for(let i=0;i<total;i++){
   const r=await p.evaluate(()=>{const s=document.querySelector('#maquina .vis-lienzo svg, #maquina svg[role], #maquina svg.vis-svg')||[...document.querySelectorAll('#maquina svg')].filter(x=>!x.closest('button')&&!x.classList.contains('ico')).sort((a,b)=>b.getBoundingClientRect().width*b.getBoundingClientRect().height-a.getBoundingClientRect().width*a.getBoundingClientRect().height)[0]; if(!s)return {canvas:!!document.querySelector('#maquina canvas')};
    const bb=s.getBBox(), vb=s.viewBox.baseVal, r=s.getBoundingClientRect(); return {cov:(bb.width*bb.height)/(vb.width*vb.height), x:(bb.x+bb.width/2-vb.x)/vb.width, y:(bb.y+bb.height/2-vb.y)/vb.height, w:Math.round(r.width), h:Math.round(r.height), ow:s.scrollWidth}});
   if(r.cov!==undefined&&(r.cov<0.2||Math.abs(r.x-0.5)>0.25||Math.abs(r.y-0.5)>0.25)) flags.push(`${w} ${k}/${id} paso ${i+1}/${total}: cobertura ${(r.cov*100).toFixed(0)}% centro (${r.x.toFixed(2)},${r.y.toFixed(2)}) lienzo ${r.w}x${r.h}`);
   if((ids.includes(id)&&(elegidos[k]||[]).includes(id))&&(i===0||i===total-1||i===Math.floor(total/2))) await p.locator('#maquina').screenshot({path:`${OUT}${id}-${w}-p${i+1}.png`});
   if(i<total-1) await p.locator('#maquina button.btn',{hasText:/^\s*Paso\s*$/}).first().click(); await p.waitForTimeout(120);}
 }}
await b.close(); console.log([...new Set(flags)].join('\n')); console.log('--ERRORES'); console.log([...new Set(errs)].join('\n'));

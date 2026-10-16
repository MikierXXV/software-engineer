import { chromium } from 'playwright'; import fs from 'node:fs';
const IDS=(process.argv[2]||'tabla-hash,arrays-y-listas-enlazadas,arboles-heaps-y-tries,algoritmos-de-ordenacion,busqueda-binaria,recursividad,programacion-dinamica,grafos-bfs-y-dfs,circuit-breaker-y-fallos-en-cascada,escalado-horizontal-y-balanceo,embeddings,diseno-de-sistemas,observer,pilas-y-colas,cache').split(',');
const CONF=[['es','claro',1440],['en','oscuro',390],['es','claro',390],['en','oscuro',1440]];
const b=await chromium.launch(); const res={};
function medir(){ // se ejecuta en página
  const pr=[]; const L=document.querySelector('.vis-lienzo'); if(!L) return ['sin lienzo'];
  const m=L.getBoundingClientRect();
  const tx=[...L.querySelectorAll('text')].filter(t=>!t.closest('.n-oculto')&&getComputedStyle(t).visibility!=='hidden'&&+getComputedStyle(t).opacity>0.05).map(t=>({t,c:t.getBoundingClientRect()})).filter(x=>x.c.width>0);
  const nom=t=>`"${(t.textContent||'').slice(0,24)}"`;
  const cut=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
  for(const {t,c} of tx){ if(c.left<m.left-1||c.right>m.right+1||c.top<m.top-1||c.bottom>m.bottom+1) pr.push('recortado '+nom(t)); if(c.height<9) pr.push('pequeño '+nom(t)+' '+c.height.toFixed(1)); }
  for(let i=0;i<tx.length;i++)for(let j=i+1;j<tx.length;j++) if(cut(tx[i].c,tx[j].c)) pr.push('pisan '+nom(tx[i].t)+'/'+nom(tx[j].t));
  const de=document.documentElement; if(de.scrollWidth>de.clientWidth+1) pr.push('DESBORDE horizontal doc '+de.scrollWidth+'>'+de.clientWidth);
  const vis=document.querySelector('#maquina'); if(vis&&vis.scrollWidth>vis.clientWidth+1) pr.push('desborde #maquina');
  for(const bt of document.querySelectorAll('#maquina button,#maquina [tabindex]')){ const c=bt.getBoundingClientRect(); if(c.width&&!bt.closest('.n-oculto')&&Math.min(c.width,c.height)<24) pr.push('táctil<24 '+(bt.getAttribute('aria-label')||bt.textContent.trim().slice(0,20))+' '+Math.round(c.width)+'x'+Math.round(c.height)); }
  return pr;
}
for(const id of IDS){ res[id]={};
 for(const [lang,tema,w] of CONF){
  const key=`${lang}-${tema}-${w}`; const ctx=await b.newContext({viewport:{width:w,height:w<500?844:900}});
  await ctx.addInitScript(([l,t])=>{try{localStorage.setItem('idioma',l);localStorage.setItem('tema',t);}catch{}},[lang,tema]);
  const p=await ctx.newPage(); const errs=[]; p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text().slice(0,160))}); p.on('pageerror',e=>errs.push('PE '+e.message));
  await p.goto('http://localhost:4173/#/c/'+id); await p.waitForTimeout(1200);
  const r={errs,pasos:[]};
  r.info=await p.evaluate(()=>({lang:document.documentElement.lang,tema:document.documentElement.dataset.tema,h1:document.querySelector('h1')?.textContent,
    btns:[...document.querySelectorAll('#maquina button')].map(b=>(b.getAttribute('aria-label')||b.textContent.trim()).slice(0,50)).filter(x=>!/^(Ir al paso|Go to step)/.test(x)),
    medidores:[...document.querySelectorAll('.vis-medidor')].map(e=>e.textContent.trim().replace(/\s+/g,' ')),
    lienzoAria:document.querySelector('.vis-lienzo')?.getAttribute('aria-label'), estadoRole:document.querySelector('.vis-estado')?.getAttribute('role'), live:document.querySelector('.vis-estado')?.getAttribute('aria-live'),
    alt:document.querySelector('.vis-alternativa')?.textContent.trim().slice(0,300), total:document.querySelectorAll('.vis-pista button').length}));
  r.medInicial=await p.evaluate(medir);
  if(w===1440||w===390) await p.locator('#maquina').screenshot({path:`cap/${id}-${key}-0.png`}).catch(()=>{});
  // recorrer pasos con Paso
  const n=r.info.total; const paso=p.locator('#maquina button.btn',{hasText:/^\s*(Paso|Step)\s*$/}).first();
  for(let i=0;i<n;i++){
    await p.waitForTimeout(1100);
    const st=await p.evaluate(()=>({estado:document.querySelector('.vis-estado')?.textContent.trim().replace(/\s+/g,' ').slice(0,400),med:[...document.querySelectorAll('.vis-medidor')].map(e=>e.textContent.trim().replace(/\s+/g,' ')).join(' | ')}));
    const pb=await p.evaluate(medir); r.pasos.push({i:i+1,...st,problemas:pb});
    if(i===Math.floor(n/2)||i===n-1) if(w===1440||w===390) await p.locator('#maquina').screenshot({path:`cap/${id}-${key}-p${i+1}.png`}).catch(()=>{});
    if(i<n-1) await paso.click().catch(e=>r.pasos.push({err:'click paso '+e.message.slice(0,80)}));
  }
  r.errs=errs; res[id][key]=r; await ctx.close();
 }
 fs.writeFileSync('crawl-'+id+'.json',JSON.stringify(res[id],null,1)); console.log('ok',id);
}
await b.close();

import { chromium } from 'playwright'; import fs from 'node:fs';
const IDS=(process.argv[2]||'tabla-hash,arrays-y-listas-enlazadas,arboles-heaps-y-tries,algoritmos-de-ordenacion,busqueda-binaria,recursividad,programacion-dinamica,grafos-bfs-y-dfs,circuit-breaker-y-fallos-en-cascada,escalado-horizontal-y-balanceo').split(',');
const [lang,tema,W]=[process.argv[3]||'es',process.argv[4]||'claro',+(process.argv[5]||1440)];
const b=await chromium.launch();
for(const id of IDS){
 const ctx=await b.newContext({viewport:{width:W,height:W<500?844:900}});await ctx.addInitScript(([l,t])=>{localStorage.setItem('idioma',l);localStorage.setItem('tema',t)},[lang,tema]);
 const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,120))});p.on('pageerror',e=>errs.push('PE '+e.message));
 await p.goto('http://localhost:4173/#/c/'+id);await p.waitForTimeout(1000);
 const cont=()=>p.evaluate(()=>document.querySelector('.vis-contador')?.textContent.trim());
 const acciones=await p.evaluate(()=>[...document.querySelectorAll('#maquina .vis-botones-sec button, #maquina .vis-botones button')].map(b=>b.textContent.trim()).filter(t=>t&&!/^(Reproducir|Pausa|Paso|Reiniciar|Play|Pause|Step|Restart)$/.test(t)));
 const nodos=await p.evaluate(()=>[...document.querySelectorAll('#maquina .vis-lienzo [role=button]')].filter(g=>!g.closest('.n-oculto')).map((g,i)=>{const r=g.getBoundingClientRect();return {i,x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,l:g.getAttribute('aria-label')||g.textContent.trim().slice(0,20)}}).filter(o=>o.w>0));
 await p.locator('#maquina .btn.pri').first().click();await p.waitForTimeout(500);
 const antes=await cont();
 // toques rápidos
 const t0=Date.now(); const clicks=[];
 for(const n of nodos.slice(0,3)){ await p.mouse.click(n.x,n.y); clicks.push(n.l); await p.waitForTimeout(60);}
 for(const a of acciones.slice(0,1)){ await p.locator('#maquina button',{hasText:a}).first().click({timeout:2000}).catch(()=>clicks.push('x'+a)); clicks.push('btn:'+a);}
 const turno=await cont(); const play=await p.evaluate(()=>document.querySelector('#maquina .btn.pri')?.textContent.trim());
 await p.waitForTimeout(6000); const despues=await cont();
 await p.locator('#maquina').screenshot({path:`cap/libre-${id}-${lang}-${tema}-${W}.png`});
 const est=await p.evaluate(()=>document.querySelector('.vis-estado')?.textContent.trim().replace(/\s+/g,' ').slice(0,200));
 console.log(id,JSON.stringify({nodos:nodos.length,acciones,antes,turno,play,despues,clicks,est,errs}));
 await ctx.close();
}
await b.close();

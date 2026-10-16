import { chromium } from 'playwright'; import fs from 'node:fs';
const IDS=(process.argv[2]||'tabla-hash,arrays-y-listas-enlazadas,arboles-heaps-y-tries,algoritmos-de-ordenacion,busqueda-binaria,recursividad,programacion-dinamica,grafos-bfs-y-dfs,circuit-breaker-y-fallos-en-cascada,escalado-horizontal-y-balanceo,pilas-y-colas,cache,observer').split(',');
const b=await chromium.launch(); const out={};
const estado=p=>p.evaluate(()=>({cont:document.querySelector('.vis-contador')?.textContent.trim(),est:document.querySelector('.vis-estado')?.textContent.trim().replace(/\s+/g,' ').slice(0,200),play:document.querySelector('#maquina .btn.pri')?.textContent.trim()}));
for(const id of IDS){ const r=out[id]={};
 // reduced motion
 {const ctx=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});await ctx.addInitScript(()=>{localStorage.setItem('idioma','es');localStorage.setItem('tema','claro')});
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:4173/#/c/'+id);await p.waitForTimeout(300);
  r.rm0=await estado(p); await p.waitForTimeout(1500); r.rm1=await estado(p);
  const tot=await p.locator('.vis-pista button').count(); r.rmTotal=tot;
  await p.locator('#maquina').screenshot({path:`cap/${id}-rm.png`}).catch(()=>{});
  // Reproducir con reduced motion
  await p.locator('#maquina .btn.pri').first().click().catch(()=>{}); await p.waitForTimeout(600); r.rmPlay=await estado(p);
  r.rmErrs=errs; await ctx.close();}
 // teclado
 {const ctx=await b.newContext({viewport:{width:1440,height:900}});await ctx.addInitScript(()=>{localStorage.setItem('idioma','es');localStorage.setItem('tema','claro')});
  const p=await ctx.newPage();await p.goto('http://localhost:4173/#/c/'+id);await p.waitForTimeout(1200);
  const liens=p.locator('#maquina .vis-lienzo');await liens.focus().catch(()=>{});
  const a=await estado(p); await p.keyboard.press('ArrowRight');await p.waitForTimeout(1500);const b2=await estado(p);
  await p.keyboard.press('ArrowLeft');await p.waitForTimeout(1500);const c=await estado(p);
  await p.keyboard.press('Space');await p.waitForTimeout(800);const d=await estado(p);await p.keyboard.press('Space');await p.waitForTimeout(300);
  r.teclado={ini:a.cont,der:b2.cont,izq:c.cont,esp:d.play+' / '+d.cont, focoEn:await p.evaluate(()=>document.activeElement?.className?.baseVal??document.activeElement?.className)};
  // Tab through; foco visible
  await p.locator('#maquina .btn.pri').first().focus(); const foc=[];
  for(let i=0;i<14;i++){ await p.keyboard.press('Tab'); foc.push(await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return 'body';const s=getComputedStyle(e);const o=s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0;const sh=s.boxShadow!=='none';const inMaq=!!e.closest('#maquina');let ring=o||sh; if(e instanceof SVGElement){const f=e.querySelector('.foco, rect, circle');ring=ring||!!f;}return (inMaq?'':'FUERA ')+(e.getAttribute('aria-label')||e.textContent.trim().slice(0,22)||e.tagName)+' ring='+ring}));}
  r.tab=foc; await ctx.close();}
 console.log(id,JSON.stringify({rm0:r.rm0,rm1:r.rm1,tot:r.rmTotal,rmPlay:r.rmPlay,errs:r.rmErrs,tec:r.teclado}));
}
fs.writeFileSync('inter.json',JSON.stringify(out,null,1)); await b.close();

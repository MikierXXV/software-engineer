import { chromium } from 'playwright';
const ids='tabla-hash,arrays-y-listas-enlazadas,arboles-heaps-y-tries,algoritmos-de-ordenacion,busqueda-binaria,recursividad,programacion-dinamica,grafos-bfs-y-dfs,circuit-breaker-y-fallos-en-cascada,escalado-horizontal-y-balanceo,pilas-y-colas,cache,observer'.split(',');
const b=await chromium.launch();
for(const W of [360,390]){const ctx=await b.newContext({viewport:{width:W,height:800}});await ctx.addInitScript(()=>{localStorage.setItem('idioma','es');localStorage.setItem('tema','claro')});const p=await ctx.newPage();
 for(const id of ids){await p.goto('http://localhost:4173/#/c/'+id);await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{const m=document.querySelector('#maquina');const L=document.querySelector('.vis-lienzo').getBoundingClientRect();const bots=[...m.querySelectorAll('.vis-botones button, .vis-botones-sec button')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.getBoundingClientRect());const lastB=Math.max(...bots.map(x=>x.bottom));const top=Math.min(...bots.map(x=>x.top));const mr=m.getBoundingClientRect();const de=document.documentElement;
   return {lienzoH:Math.round(L.height),lienzoW:Math.round(L.width),maqH:Math.round(mr.height),parametrosH:Math.round((m.querySelector('.vis-parametros')?.getBoundingClientRect().height)||0),distLienzoAUltimoBoton:Math.round(lastB-L.top),desborde:de.scrollWidth>de.clientWidth}});
  console.log(W,id.padEnd(36),JSON.stringify(r));}
 await ctx.close();}
await b.close();

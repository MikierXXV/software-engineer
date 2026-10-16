import { chromium } from 'playwright';
const ids='tabla-hash,arrays-y-listas-enlazadas,arboles-heaps-y-tries,algoritmos-de-ordenacion,busqueda-binaria,recursividad,programacion-dinamica,grafos-bfs-y-dfs,circuit-breaker-y-fallos-en-cascada,escalado-horizontal-y-balanceo,embeddings,diseno-de-sistemas'.split(',');
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900}});await ctx.addInitScript(()=>{localStorage.setItem('idioma','en');localStorage.setItem('tema','claro')});
const p=await ctx.newPage();
for(const id of ids){await p.goto('http://localhost:4173/#/c/'+id);await p.waitForTimeout(900);
 const r=await p.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.textContent.trim();if(!t||n.parentElement.closest('pre,code,script,style'))continue;if(/[áéíóúñ¿¡]|\b(el|la|los|las|de|que|para|con|una|un)\b/i.test(t)&&/[áéíóúñ¿¡]|\b(el|la|los|las|que|para|con|una)\b/.test(t))o.push(t.slice(0,90));}
  const h1=[...document.querySelectorAll('h1')].map(h=>[h.textContent.trim(),h.getBoundingClientRect().height,getComputedStyle(h).display,h.closest('[hidden]')?'hidden':'']);return {o:[...new Set(o)].slice(0,8),h1,title:document.title}});
 console.log(id,JSON.stringify(r));}
await b.close();

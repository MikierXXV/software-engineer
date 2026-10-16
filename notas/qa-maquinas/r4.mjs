import {abrir} from './ses.mjs';
const cfg={
 'arboles-heaps-y-tries':[/Insertar el siguiente/],
 'algoritmos-de-ordenacion':[/^\s*Siguiente paso/],
 'busqueda-binaria':[/^\s*Siguiente paso/],
 'recursividad':[/^\s*Llamar/],
 'programacion-dinamica':[/Calcular el siguiente/],
 'grafos-bfs-y-dfs':[/Visitar el siguiente/]};
for(const [id,acts] of Object.entries(cfg)){
 const S=await abrir(id); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reto/); await w(500); console.log('##',id,'ON:',(await S.est()).slice(0,200));
 for(const a of acts){ await S.btn(a); await w(2500); console.log(' Q:',await S.est()); 
  console.log(' items:',(await S.items()).join(' | ').slice(0,500));
  console.log(' btns:',await S.p.evaluate(()=>[...document.querySelectorAll('#maquina button')].filter(b=>b.getBoundingClientRect().width>0&&!b.closest('.vis-pista')&&!b.closest('.vis-seg-wrap')).map(b=>(b.textContent.trim()||b.getAttribute('aria-label')).slice(0,30)).join(' · ')));
  await S.foto('r4-'+id);}
 console.log(' errs',S.errs); await S.b.close();}

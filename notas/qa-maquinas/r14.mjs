import {abrir} from './ses.mjs';
const cfg=[['tabla-hash',/Insertar la siguiente/],['grafos-bfs-y-dfs',/Visitar el siguiente/],['recursividad',/^\s*Llamar/],['arboles-heaps-y-tries',/Insertar el siguiente/],['programacion-dinamica',/Calcular el siguiente/]];
for(const [id,re] of cfg){const S=await abrir(id); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reproducir/); await w(400);
 const l=S.p.locator('#maquina button',{hasText:re}).first(); for(let i=0;i<6;i++){await l.click({force:true,delay:0});await w(40);}
 const t0=await S.est(); await w(9000); console.log(id,'| justo:',t0.slice(0,70),'| 9s después:',(await S.est()).slice(0,110),'|',(await S.med()).slice(0,120),S.errs); await S.b.close();}

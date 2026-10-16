import {abrir} from './ses.mjs';
for(const id of ['algoritmos-de-ordenacion','busqueda-binaria']){
 const S=await abrir(id); const w=ms=>S.p.waitForTimeout(ms);
 const c=()=>S.p.evaluate(()=>document.querySelector('.vis-contador').textContent.trim());
 await S.p.locator('#maquina button.btn',{hasText:/^\s*Paso\s*$/}).click(); await w(2500); console.log(id,'Paso x1:',await c(),'|',(await S.est()).slice(0,110));
 await S.p.locator('#maquina button.btn',{hasText:/^\s*Paso\s*$/}).click(); await w(2500); console.log(' Paso x2:',await c(),'|',(await S.est()).slice(0,110));
 await S.btn(/^\s*Reiniciar/); await w(800);
 await S.btn(/^\s*Siguiente paso/); await w(2500); console.log(' Siguiente paso x1:',await c(),'|',(await S.est()).slice(0,110));
 await S.btn(/^\s*Siguiente paso/); await w(2500); console.log(' Siguiente paso x2:',await c(),'|',(await S.est()).slice(0,110),'|',await S.med());
 await S.b.close();}

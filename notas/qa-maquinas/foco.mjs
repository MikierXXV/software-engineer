import {abrir} from './ses.mjs';
for(const [id,tema] of [['tabla-hash','claro'],['grafos-bfs-y-dfs','oscuro'],['escalado-horizontal-y-balanceo','oscuro']]){
 const S=await abrir(id,{tema}); const w=ms=>S.p.waitForTimeout(ms);
 // Tab hasta el primer nodo del lienzo
 let hit=false; for(let i=0;i<40&&!hit;i++){ await S.p.keyboard.press('Tab'); hit=await S.p.evaluate(()=>!!document.activeElement?.closest?.('.vis-lienzo')&&document.activeElement.getAttribute('role')==='button'); }
 await w(300); console.log(id,'nodo enfocado:',hit,await S.p.evaluate(()=>document.activeElement.getAttribute('aria-label')));
 await S.foto('foco-'+id+'-nodo');
 // pasar al botón Paso
 await S.p.locator('#maquina button.btn',{hasText:/^\s*Paso\s*$/}).first().focus(); await S.p.keyboard.press('Tab'); await S.p.keyboard.press('Shift+Tab'); await w(300); await S.foto('foco-'+id+'-boton');
 // Enter sobre un nodo: activa
 await S.b.close();}

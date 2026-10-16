import {abrir} from './ses.mjs';
{const S=await abrir('programacion-dinamica'); const w=ms=>S.p.waitForTimeout(ms);
 for(const tab of ['Recursión ingenua','Con memoización','Tabla ascendente']){
  await S.p.locator('#maquina .vis-opcion',{hasText:tab}).first().click(); await w(1200);
  const vis=await S.p.evaluate(()=>[...document.querySelectorAll('#maquina .btn')].filter(b=>b.getBoundingClientRect().width>0&&!b.closest('.vis-pista')).map(b=>b.textContent.trim()).join(' · '));
  console.log(tab,'=>',vis,'|',(await S.est()).slice(0,160));}
 await S.p.locator('#maquina .vis-opcion',{hasText:'Con memoización'}).first().click(); await w(800);
 await S.btn(/^\s*Reto/); await w(400); await S.btn(/Calcular el siguiente/); await w(2500);
 console.log('Q:',await S.est()); console.log((await S.items()).join(' | ').slice(0,400)); await S.foto('r5-dp'); console.log(S.errs); await S.b.close();}
{const S=await abrir('grafos-bfs-y-dfs'); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reto/); await w(400); await S.btn(/Visitar el siguiente/); await w(2500);
 console.log('G Q:',await S.est()); console.log((await S.items()).join(' | ').slice(0,500)); await S.foto('r5-grafo'); console.log(S.errs); await S.b.close();}

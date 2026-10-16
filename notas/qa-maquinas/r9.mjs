import {abrir} from './ses.mjs';
for(const tab of ['En profundidad','Dijkstra']){
 const S=await abrir('grafos-bfs-y-dfs',{rm:true}); const w=ms=>S.p.waitForTimeout(ms);
 await S.p.locator('#maquina .vis-opcion',{hasText:tab}).first().click(); await w(1500);
 const n=await S.p.locator('.vis-pista button').count(); console.log('##',tab,'pasos',n);
 for(let i=1;i<=n;i++){ await S.p.locator('.vis-pista button').nth(i-1).click(); await w(500); console.log(' ',i,(await S.est()).replace(/^Paso \d+ de \d+/,'').slice(0,240),'||',await S.med());}
 await S.foto('r9-'+tab.slice(0,4)); console.log(S.errs); await S.b.close();}

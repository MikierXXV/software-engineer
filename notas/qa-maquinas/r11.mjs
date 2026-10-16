import {abrir} from './ses.mjs';
const S=await abrir('embeddings',{rm:true}); const w=ms=>S.p.waitForTimeout(ms);
const qs=await S.p.locator('#maquina .vis-opcion').allTextContents(); console.log(qs);
for(const q of ['quiero empezar','mi programa','guitarra']){ await S.p.locator('#maquina .vis-opcion',{hasText:q}).first().click(); await w(1200); await S.p.locator('#maquina .vis-lienzo').screenshot({path:'cap/emb-'+q.split(' ')[0]+'.png'});}
await S.p.locator('#maquina button',{hasText:'Ver en 2D'}).click(); await w(1200); await S.p.locator('#maquina').screenshot({path:'cap/emb-2d.png'}); console.log(S.errs); await S.b.close();

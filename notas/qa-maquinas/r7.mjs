import {abrir} from './ses.mjs';
for(const [lang,tema,W] of [['es','claro',1440],['en','oscuro',390]]) for(const tab of (lang==='es'?['Heap de mínimos','Trie']:['Min-heap','Trie'])){
 const S=await abrir('arboles-heaps-y-tries',{lang,tema,W}); const w=ms=>S.p.waitForTimeout(ms);
 await S.p.locator('#maquina .vis-opcion',{hasText:tab}).first().click(); await w(1200);
 const n=await S.p.locator('.vis-pista button').count(); console.log('##',lang,W,tab,'pasos',n);
 for(let i=0;i<n;i++){ await w(1400); console.log(' ',i+1,(await S.est()).replace(/^Paso \d+ de \d+|^Step \d+ of \d+/,'').slice(0,210),'||',await S.med());
  if(i<n-1) await S.p.locator('#maquina button.btn',{hasText:/^\s*(Paso|Step)\s*$/}).first().click();}
 await S.foto(`r7-${lang}-${W}-${tab.slice(0,4)}`);
 const pr=await S.p.evaluate(()=>{const L=document.querySelector('.vis-lienzo');const m=L.getBoundingClientRect();const o=[];const tx=[...L.querySelectorAll('text')].filter(t=>!t.closest('.n-oculto')&&getComputedStyle(t).visibility!=='hidden').map(t=>({t,c:t.getBoundingClientRect()})).filter(x=>x.c.width>0);for(const {t,c} of tx){if(c.left<m.left-1||c.right>m.right+1||c.top<m.top-1||c.bottom>m.bottom+1)o.push('recortado '+t.textContent.slice(0,20));}for(let i=0;i<tx.length;i++)for(let j=i+1;j<tx.length;j++){const a=tx[i].c,b=tx[j].c;if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)o.push('pisan '+tx[i].t.textContent.slice(0,15)+'/'+tx[j].t.textContent.slice(0,15))}return o});
 console.log('  problemas:',pr,S.errs); await S.b.close();}

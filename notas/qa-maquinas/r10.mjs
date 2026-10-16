import {abrir} from './ses.mjs';
for(const [lang,tema,W] of [['es','claro',1440],['en','oscuro',390],['es','claro',390]]){
 const S=await abrir('diseno-de-sistemas',{lang,tema,W,rm:true}); const w=ms=>S.p.waitForTimeout(ms);
 await S.p.locator('#maquina .vis-opcion').nth(1).click(); await w(1200);
 const n=await S.p.locator('.vis-pista button').count(); const prob=new Set();
 for(let i=0;i<n;i++){ await S.p.locator('.vis-pista button').nth(i).click(); await w(500);
  (await S.p.evaluate(()=>{const L=document.querySelector('.vis-lienzo');const m=L.getBoundingClientRect();const o=[];const tx=[...L.querySelectorAll('text')].filter(t=>!t.closest('.n-oculto')&&getComputedStyle(t).visibility!=='hidden'&&+getComputedStyle(t).opacity>0.05).map(t=>({t,c:t.getBoundingClientRect()})).filter(x=>x.c.width>0);for(const {t,c} of tx){if(c.left<m.left-1||c.right>m.right+1||c.top<m.top-1||c.bottom>m.bottom+1)o.push('recortado '+t.textContent.slice(0,20));if(c.height<9)o.push('pequeño '+t.textContent.slice(0,15)+' '+c.height.toFixed(1))}for(let i=0;i<tx.length;i++)for(let j=i+1;j<tx.length;j++){const a=tx[i].c,b=tx[j].c;if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)o.push('pisan '+tx[i].t.textContent.slice(0,15)+'/'+tx[j].t.textContent.slice(0,15))}return o})).forEach(x=>prob.add(i+1+': '+x));}
 console.log(lang,W,'pasos',n,[...prob],S.errs); await S.foto(`r10-${lang}-${W}`); await S.b.close();}

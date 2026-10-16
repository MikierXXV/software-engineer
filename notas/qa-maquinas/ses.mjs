import { chromium } from 'playwright';
export async function abrir(id,{lang='es',tema='claro',W=1440,rm=false}={}){
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:W,height:W<500?844:900},reducedMotion:rm?'reduce':'no-preference'});
 await ctx.addInitScript(([l,t])=>{localStorage.setItem('idioma',l);localStorage.setItem('tema',t)},[lang,tema]);
 const p=await ctx.newPage(); const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,120))});p.on('pageerror',e=>errs.push('PE '+e.message));
 await p.goto('http://localhost:4173/#/c/'+id); await p.waitForTimeout(900);
 const S={b,p,errs};
 S.est=()=>p.evaluate(()=>document.querySelector('.vis-estado')?.textContent.trim().replace(/\s+/g,' ').slice(0,320));
 S.med=()=>p.evaluate(()=>[...document.querySelectorAll('.vis-medidor')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.textContent.trim().replace(/\s+/g,' ')).join(' | '));
 S.items=()=>p.evaluate(()=>[...document.querySelectorAll('#maquina .vis-lienzo [role=button]')].filter(e=>!e.closest('.n-oculto')&&e.getBoundingClientRect().width>0).map((e,i)=>i+':'+(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,70)));
 // clic en un elemento del lienzo por trozo de etiqueta (índice n entre coincidencias)
 S.toca=async(txt,n=0)=>{const ok=await p.evaluate(([t,n])=>{document.querySelectorAll('[data-qa]').forEach(e=>e.removeAttribute('data-qa'));const l=[...document.querySelectorAll('#maquina .vis-lienzo [role=button]')].filter(e=>!e.closest('.n-oculto')&&e.getBoundingClientRect().width>0&&((e.getAttribute('aria-label')||'')+' '+e.textContent).includes(t));const e=l[n];if(!e)return false;e.setAttribute('data-qa','1');return true},[txt,n]); if(!ok) return false; await p.locator('[data-qa="1"]').click({timeout:3000,force:true}); return true;};
 S.btn=async(re)=>{await p.locator('#maquina button',{hasText:re}).first().click();};
 S.foto=(n)=>p.locator('#maquina').screenshot({path:`cap/${n}.png`});
 S.fin=async()=>{await b.close();};
 return S;}

import { chromium } from 'playwright';
const id=process.argv[2]; const lang=process.argv[3]||'es', tema=process.argv[4]||'claro', W=+(process.argv[5]||1440);
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:W,height:W<500?844:900}});
await ctx.addInitScript(([l,t])=>{localStorage.setItem('idioma',l);localStorage.setItem('tema',t)},[lang,tema]);
const p=await ctx.newPage(); const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,120))});p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:4173/#/c/'+id); await p.waitForTimeout(1000);
const dump=()=>p.evaluate(()=>({est:document.querySelector('.vis-estado')?.textContent.trim().replace(/\s+/g,' ').slice(0,300),
 items:[...document.querySelectorAll('#maquina button, #maquina .vis-lienzo [role=button]')].filter(e=>!e.closest('.n-oculto')&&!e.closest('.vis-pista')&&!e.closest('.vis-seg-wrap')&&e.getBoundingClientRect().width>0).map(e=>(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,60)+(e.disabled?' [disabled]':'')+(e.getAttribute('aria-pressed')?' pressed='+e.getAttribute('aria-pressed'):''))}));
const reto=p.locator('#maquina button',{hasText:/^\s*(Reto|Challenge)/}).first();
await reto.click(); await p.waitForTimeout(900);
const d=await dump(); console.log(JSON.stringify(d,null,0));
await p.locator('#maquina').screenshot({path:`cap/reto-${id}-${lang}-${tema}-${W}-a.png`});
console.log('ERRS',errs); await b.close();

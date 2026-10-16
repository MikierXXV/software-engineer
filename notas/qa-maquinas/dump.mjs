import { chromium } from 'playwright';
const id = process.argv[2]; const w = +(process.argv[3]||1440);
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:w,height:900}});
const errs=[]; p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())}); p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto(`http://localhost:4173/#/c/${id}`); await p.waitForTimeout(1500);
const r = await p.evaluate(()=>{
  const v=document.querySelector('.vis')||document.querySelector('[class*=vis-]');
  const out={};
  out.contenedores=[...document.querySelectorAll('[class^=vis]')].map(e=>e.className).slice(0,30);
  out.botones=[...document.querySelectorAll('button')].map(b=>(b.className+'|'+(b.getAttribute('aria-label')||'')+'|'+b.textContent.trim().slice(0,40)));
  out.vivas=[...document.querySelectorAll('[aria-live],[role]')].map(e=>e.tagName+'.'+e.className+' live='+e.getAttribute('aria-live')+' role='+e.getAttribute('role')+' :: '+e.textContent.trim().slice(0,100));
  out.h=[...document.querySelectorAll('h1,h2,h3')].map(h=>h.textContent.trim());
  return out;});
console.log(JSON.stringify(r,null,1)); console.log('ERRS',errs);
await b.close();

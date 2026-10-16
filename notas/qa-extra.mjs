import { chromium } from 'playwright';
const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:1440,height:900}}); const p = await ctx.newPage();
const ids = (await (await fetch('http://localhost:4174/')).text()) && JSON.parse((await import('node:fs')).readFileSync('content/indices/es.json','utf8').toString());
const lista = (ids.conceptos||ids).map(c=>c.id);
let cur; p.on('console', m=>{ if(m.type()==='error') console.log('ERR', cur, m.text().slice(0,120)); }); p.on('pageerror', e=>console.log('PAGEERROR',cur,e.message));
const bad=[];
for (const id of lista){ cur=id; await p.goto('http://localhost:4174/#/c/'+id); await p.waitForTimeout(700);
  const r = await p.evaluate(()=>{const t=document.body.innerText; const m=t.match(/\b\d{1,2}:\d{2}\b|Ver desde|desde 0?0:/gi); const bt=(t.match(/BettaTech/g)||[]).length; const vh=document.querySelector('#maquina canvas,#maquina svg'); const bb=document.querySelector('#maquina')?.getBoundingClientRect(); return {m,bt,h:bb&&Math.round(bb.height),w:document.documentElement.scrollWidth}});
  if (r.m||r.bt>2||!r.h||r.h<200) bad.push([id,JSON.stringify(r)]); }
console.log(lista.length,'conceptos'); console.log(bad.join('\n')); await b.close();

import { chromium } from 'playwright';
const b=await chromium.launch(); const U='http://localhost:4174/';
for(const [w,h,t] of [[390,844,'claro'],[1440,900,'oscuro']]){const c=await b.newContext({viewport:{width:w,height:h}}); await c.addInitScript(x=>localStorage.setItem('tema',x),t); const p=await c.newPage();
 for(const [id,n] of [['dom-y-dom-virtual',1],['rag',2],['cache',1]]){await p.goto(U+'#/c/'+id);await p.waitForTimeout(1000);for(let i=1;i<n;i++)await p.locator('#maquina button.btn',{hasText:/^\s*Paso\s*$/}).first().click();await p.waitForTimeout(400);await p.locator('#maquina').screenshot({path:`notas/capturas-qa/mec/re-${id}-${w}-${t}.png`});}}
await b.close();

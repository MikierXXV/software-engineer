import { chromium } from 'playwright';
const b = await chromium.launch();
for (const i of ['es','en']) {
  const ctx = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true });
  await ctx.addInitScript(([i])=>{localStorage.setItem('tema','claro');localStorage.setItem('idioma',i)},[i]);
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/#/c/paradigmas-de-programacion',{waitUntil:'networkidle'}); await p.waitForTimeout(1000);
  const segs = p.locator('#maquina .vis-seg button'); const n = await segs.count();
  for (let k=0;k<n;k++) {
    await segs.nth(k).click(); await p.waitForTimeout(500);
    const nom = (await segs.nth(k).innerText()).trim();
    const paso = p.locator('#maquina .vis-botones button', { hasText: /Paso|Step/ }).first();
    let est='';
    const tot=+(((await p.locator('.vis-estado').innerText()).match(/(?:DE|OF)\s+(\d+)/)||[])[1]); for (let j=1;j<tot;j++){ await paso.click({force:true}); await p.waitForTimeout(1500); }
    await p.waitForTimeout(800);
    const info = await p.evaluate(()=>({pista:document.querySelector('.vis-pista')?.innerText, estado:document.querySelector('.vis-estado')?.innerText, desborde:document.documentElement.scrollWidth-document.documentElement.clientWidth, nodos:[...document.querySelectorAll('#maquina .vis-lienzo [data-id]')].map(e=>{const r=e.getBoundingClientRect(),l=document.querySelector('#maquina .vis-lienzo').getBoundingClientRect();return [e.getAttribute('data-id'),Math.round(r.left-l.left),Math.round(r.right-l.right),Math.round(r.top-l.top),Math.round(r.bottom-l.bottom)]})}));
    console.log(i,nom,JSON.stringify(info).slice(0,600));
    await p.locator('#maquina').screenshot({path:`notas/qa-86/despues/paradigmas-${i}-${k}-${nom.replace(/\W/g,'')}-ultimo-390.png`});
  }
  await ctx.close();
}
await b.close();

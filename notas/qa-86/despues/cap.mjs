import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const casos = [
  ['embeddings','es','claro',390,'#maquina'],['embeddings','en','oscuro',390,'#maquina'],['embeddings','es','claro',1440,'#maquina'],
  ['tabla-hash','es','oscuro',390,'.cod'],['agentes-y-herramientas','es','claro',390,'.cod'],
  ['diseno-de-sistemas','es','claro',390,'#maquina'],['diseno-de-sistemas','es','claro',1440,'#maquina'],
  ['monolito-y-microservicios','es','oscuro',390,'.comp'],
];
for (const [id,i,tema,w,sel] of casos) {
  const ctx = await b.newContext({ viewport:{width:w,height:900} });
  await ctx.addInitScript(([i,t])=>{localStorage.setItem('tema',t);localStorage.setItem('idioma',i)},[i,tema]);
  const p = await ctx.newPage();
  const msgs=[]; p.on('console',m=>{if(m.type()!=='log')msgs.push(m.text())}); p.on('pageerror',e=>msgs.push(String(e)));
  await p.goto(`http://localhost:4173/#/c/${id}`,{waitUntil:'networkidle'}); await p.waitForTimeout(1500);
  const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded();
  await el.screenshot({path:`notas/qa-86/despues/${id}-${i}-${tema}-${w}.png`});
  const info = await p.evaluate(()=>{const c=document.querySelector('#maquina canvas');const bt=[...document.querySelectorAll('#maquina .vis-botones button')].map(b=>b.innerText.trim()+'|'+(b.title||''));return {canvas:c?[c.clientWidth,c.clientHeight]:null,bt}});
  console.log(id,i,tema,w,JSON.stringify(info),msgs.join(' ; ').slice(0,200));
  await ctx.close();
}
await b.close();

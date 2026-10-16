import { chromium } from 'playwright';
const L = [['paradigmas-de-programacion','en','oscuro','#maquina'],['paradigmas-de-programacion','es','claro','.comp'],['monolito-y-microservicios','es','oscuro','.comp'],['circuit-breaker-y-fallos-en-cascada','en','claro','.cod'],['strategy','es','oscuro','.cod'],['replicacion-y-sharding','en','claro','.comp'],['embeddings','es','claro','#maquina'],['tabla-hash','es','oscuro','.cod'],['observer','en','oscuro','.cod'],['scrum','es','claro','.comp']];
const b = await chromium.launch();
for (const [id,i,t,sel] of L) {
  const ctx = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true });
  await ctx.addInitScript(([t,i])=>{localStorage.setItem('tema',t);localStorage.setItem('idioma',i)},[t,i]);
  const p = await ctx.newPage();
  await p.goto(`http://localhost:4173/#/c/${id}`,{waitUntil:'load'}); await p.waitForSelector('section.bloque'); await p.waitForTimeout(1200);
  const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await el.screenshot({path:`notas/qa-86/recorte-${id}-${i}-${t}-390-${sel.replace(/[#.]/g,'')}.png`});
  await ctx.close();
}
await b.close();

import { chromium } from 'playwright';
const L = [
 ['diseno-de-sistemas','es','claro',1440],['cdn','en','oscuro',390],['monolito-y-microservicios','es','oscuro',390],['circuit-breaker-y-fallos-en-cascada','en','claro',390],
 ['api-rest-y-metodos-http','es','claro',390],['condiciones-de-carrera','en','oscuro',1440],['normalizacion','es','oscuro',390],['replicacion-y-sharding','en','claro',1440],
 ['serverless','es','claro',390],['feature-flags','en','oscuro',390],['strategy','es','oscuro',390],['principios-solid','en','claro',390],
 ['dom-y-dom-virtual','es','claro',390],['renderizado-csr-ssr-ssg','en','oscuro',390],['paradigmas-de-programacion','es','claro',1440],['paradigmas-de-programacion','en','oscuro',390],
 ['paradigmas-de-programacion','es','oscuro',390],['grafos-bfs-y-dfs','en','claro',390],['tabla-hash','es','oscuro',1440],['p-vs-np','en','claro',390],
 ['git-ramas-y-merge','es','claro',390],['terminal-y-bash','en','oscuro',390],['embeddings','es','claro',390],['embeddings','en','oscuro',1440],['atencion-y-transformers','en','claro',390],
 ['prompt-injection','es','oscuro',390],['ai-gateway','en','claro',390],['scrum','es','claro',390],['cobertura-y-mutation-testing','en','oscuro',390],['piramide-de-testing','es','oscuro',1440],
 ['tdd','en','claro',390],['rag','es','oscuro',390],['cache','en','oscuro',390],['busqueda-binaria','es','claro',390]];
const b = await chromium.launch();
for (const [id,i,t,w] of L) {
  const ctx = await b.newContext({ viewport:{width:w,height:w<500?844:900}, hasTouch:w<500 });
  await ctx.addInitScript(([t,i])=>{localStorage.setItem('tema',t);localStorage.setItem('idioma',i)},[t,i]);
  const p = await ctx.newPage();
  await p.goto(`http://localhost:4173/#/c/${id}`,{waitUntil:'load'}); await p.waitForSelector('section.bloque');
  await p.evaluate(async()=>{document.querySelectorAll('details').forEach(d=>d.open=true);for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)});
  await p.waitForTimeout(900);
  await p.screenshot({path:`notas/qa-86/${id}-${i}-${t}-${w}.png`,fullPage:true});
  await ctx.close();
}
await b.close();

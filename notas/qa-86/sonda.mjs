import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [w,i] of [[1440,'es'],[390,'es'],[390,'en']]) {
const ctx = await b.newContext({viewport:{width:w,height:900}}); await ctx.addInitScript(([i])=>{localStorage.setItem('tema','claro');localStorage.setItem('idioma',i)},[i]);
const p = await ctx.newPage();
await p.goto('http://localhost:4173/#/c/diseno-de-sistemas',{waitUntil:'networkidle'}); await p.waitForTimeout(1200);
await p.locator('.vis-lienzo').screenshot({path:`notas/qa-86/recorte-diseno-de-sistemas-${i}-claro-${w}-lienzo.png`}); await ctx.close();}
await b.close();

import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
let cur='';p.on('console',m=>{if(m.type()==='error')console.log(cur,'|',m.text().slice(0,90),JSON.stringify(m.location()))});
const U='http://localhost:4174/';
cur='portada';await p.goto(U);await p.waitForTimeout(500);
cur='familia';await p.click('#rail a.chip:nth-child(4)');await p.waitForTimeout(400);
cur='panel';await p.click('#btn-filtros');await p.waitForTimeout(400);await p.locator('#ops .op').nth(2).click();await p.waitForTimeout(300);await p.click('#aplicar-panel');await p.waitForTimeout(400);
cur='busqueda';await p.goto(U+'#/');await p.fill('#q','cache');await p.waitForTimeout(500);await p.fill('#q','zzzzqq');await p.waitForTimeout(500);
cur='paleta';await p.goto(U+'#/');await p.keyboard.press('Control+k');await p.keyboard.type('hash');await p.waitForTimeout(400);await p.keyboard.press('Escape');
for(const c of ['observer','principios-solid','tabla-hash','cache','indices-de-base-de-datos','contenedores-docker','rag']){cur=c;await p.goto(U+'#/c/'+c);await p.waitForTimeout(1000);}
cur='ruta';await p.goto(U+'#/r/cimientos');await p.waitForTimeout(600);
await b.close();

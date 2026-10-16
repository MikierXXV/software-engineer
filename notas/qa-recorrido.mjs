import { chromium } from 'playwright';
const U = 'http://localhost:4174/';
const OUT = 'notas/capturas-qa/';
const log = [];
const L = (...a) => { console.log(...a); log.push(a.join(' ')); };
const b = await chromium.launch();
const conceptos = ['observer','principios-solid','tabla-hash','cache','indices-de-base-de-datos','contenedores-docker','rag','dom-y-dom-virtual','scrum','terminal-y-bash'];
for (const [w,h,wn] of [[1440,900,'1440'],[390,844,'390']]) for (const tema of ['claro','oscuro']) {
  const ctx = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:1, hasTouch: w<500 });
  await ctx.addInitScript(t => localStorage.setItem('tema', t), tema);
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if (m.type()==='error'||m.type()==='warning') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERROR '+e.message));
  const tag = `${wn}-${tema}`;
  const shot = async (n, full=true) => p.screenshot({ path: `${OUT}${n}-${tag}.png`, fullPage: full });
  const hov = async (n) => { const o = await p.evaluate(()=>document.documentElement.scrollWidth - document.documentElement.clientWidth); if (o>0) L(`DESBORDE ${n} ${tag}: +${o}px`); };
  await p.goto(U); await p.waitForSelector('.card'); await p.waitForTimeout(500);
  await shot('portada'); await hov('portada');
  // familia
  await p.click('#rail a.chip:nth-child(4)'); await p.waitForTimeout(400); await shot('portada-familia'); await hov('portada-familia');
  // panel filtros
  await p.click('#btn-filtros'); await p.waitForTimeout(400); await p.screenshot({path:`${OUT}portada-panel-${tag}.png`});
  const op = p.locator('#ops .op').nth(2); await op.click(); await p.waitForTimeout(300); await p.screenshot({path:`${OUT}portada-panel-tipo-${tag}.png`});
  const txt = await p.locator('#aplicar-panel').textContent(); L(`${tag} aplicar: ${txt}`);
  await p.click('#aplicar-panel'); await p.waitForTimeout(400); await shot('portada-filtrada'); await hov('portada-filtrada');
  // quitar chips
  const pills = await p.locator('#activos .pill-act').count(); L(`${tag} pills activos: ${pills}`);
  for (let i=0;i<4 && await p.locator('#activos .pill-act a, #activos .pill-act button').count();i++){ await p.locator('#activos .pill-act a, #activos .pill-act button').first().click(); await p.waitForTimeout(250);} 
  await p.screenshot({path:`${OUT}portada-chips-quitados-${tag}.png`});
  // buscador
  await p.goto(U+'#/'); await p.waitForTimeout(300);
  await p.fill('#q','cache'); await p.waitForTimeout(500); await shot('portada-busqueda'); await hov('busqueda');
  await p.fill('#q','zzzzqq'); await p.waitForTimeout(500); await shot('portada-sin-resultados');
  await p.fill('#q',''); 
  // paleta
  await p.goto(U+'#/'); await p.waitForTimeout(300);
  await p.keyboard.press('Control+k'); await p.waitForTimeout(400); await p.keyboard.type('hash'); await p.waitForTimeout(400);
  await p.screenshot({path:`${OUT}paleta-${tag}.png`}); await p.keyboard.press('Escape');
  // conceptos
  for (const c of conceptos) {
    await p.goto(`${U}#/c/${c}`); await p.waitForSelector('.vis-mando, .maq', {timeout:8000}).catch(()=>L(`SIN MANDO ${c} ${tag}`)); await p.waitForTimeout(900);
    await shot(`c-${c}`); await hov(c);
    const lienzo = p.locator('#maquina');
    await lienzo.screenshot({ path:`${OUT}m-${c}-0-${tag}.png` }).catch(()=>{});
    const btns = await p.locator('#maquina .vis-mando button, #maquina button.btn').allTextContents().catch(()=>[]);
    if (c==='observer'||c==='principios-solid'||c==='tabla-hash'||c==='rag'||c==='cache'||wn==='1440'&&false) {
      L(`${tag} ${c} botones: ${JSON.stringify(btns.map(s=>s.trim()))}`);
      const clickT = async (re) => { const l = p.locator('#maquina button.btn', {hasText: re}).first(); if (await l.count()) { await l.click(); await p.waitForTimeout(500); return true;} L(`FALTA botón ${re} en ${c} ${tag}`); return false; };
      await clickT(/^\s*Paso\s*$/); await clickT(/^\s*Paso\s*$/); await lienzo.screenshot({path:`${OUT}m-${c}-paso2-${tag}.png`});
      const atras = p.locator('#maquina button[aria-label="Paso anterior"], #maquina button:has-text("Atrás")').first();
      if (await atras.count()) { await atras.click(); await p.waitForTimeout(300);} else L(`FALTA Atrás ${c} ${tag}`);
      await clickT(/Reproducir/); await p.waitForTimeout(2500); await lienzo.screenshot({path:`${OUT}m-${c}-play-${tag}.png`});
      await clickT(/Pausa/);
      await clickT(/Reiniciar/); await p.waitForTimeout(300);
      const est = await p.locator('.vis-contador').first().textContent(); L(`${tag} ${c} tras reiniciar: ${est}`);
      // atajos
      await p.locator('#maquina .vis-lienzo, #maquina svg, #maquina canvas').first().focus().catch(()=>{});
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
      L(`${tag} ${c} tras 2 flechas: ${await p.locator('.vis-contador').first().textContent()}`);
      await p.keyboard.press('ArrowLeft');
      L(`${tag} ${c} tras flecha izq: ${await p.locator('.vis-contador').first().textContent()}`);
      // parámetros
      const inputs = p.locator('#maquina .vis-parametros input, #maquina .vis-parametros select, #maquina .vis-parametros button');
      const ni = await inputs.count(); L(`${tag} ${c} controles de parámetro: ${ni}`);
      if (ni) { const f = inputs.first(); const tipo = await f.evaluate(e=>e.tagName+':'+(e.type||'')); 
        if (tipo.includes('range')) { await f.focus(); await p.keyboard.press('End'); } else await f.click();
        await p.waitForTimeout(500); await lienzo.screenshot({path:`${OUT}m-${c}-param-${tag}.png`}); L(`${tag} ${c} param ${tipo}`);}
    }
  }
  // ruta
  await p.goto(U+'#/r/cimientos'); await p.waitForTimeout(600); await shot('ruta'); await hov('ruta');
  L(`${tag} errores consola: ${JSON.stringify([...new Set(errs)])}`);
  await ctx.close();
}
await b.close();

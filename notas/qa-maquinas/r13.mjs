import {abrir} from './ses.mjs';
const S=await abrir('busqueda-binaria',{W:360,rm:true}); const w=ms=>S.p.waitForTimeout(ms);
await S.p.locator('.vis-pista button').nth(4).click(); await w(700); await S.p.locator('.vis-lienzo').screenshot({path:'cap/bb-360-p5.png'}); await S.b.close();
const T=await abrir('busqueda-binaria',{W:1440,rm:true}); await T.p.locator('.vis-pista button').nth(3).click(); await w(700); await T.p.locator('.vis-lienzo').screenshot({path:'cap/bb-1440-p4.png'}); await T.b.close();

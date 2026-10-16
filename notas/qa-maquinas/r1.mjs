import {abrir} from './ses.mjs';
const S=await abrir('tabla-hash'); const w=ms=>S.p.waitForTimeout(ms);
await S.btn(/^\s*Reto/); await w(400);
await S.p.locator('#maquina svg [aria-label*="Siguiente clave"]').first().click(); await w(2500); console.log('A',await S.est(), await S.med());
await S.foto('r-hash-key');
console.log(S.errs); await S.fin();

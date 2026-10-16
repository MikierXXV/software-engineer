import {abrir} from './ses.mjs';
const S=await abrir('arrays-y-listas-enlazadas'); const w=ms=>S.p.waitForTimeout(ms);
await S.btn(/^\s*Reto/); await w(400);
await S.toca('Posición 2 del array'); await w(1200); await S.toca('Lista');
let last=''; for(let i=0;i<20;i++){ const e=await S.est(); if(e!==last){console.log(i*300,e);last=e;} await w(300);}
console.log(S.errs); await S.fin();

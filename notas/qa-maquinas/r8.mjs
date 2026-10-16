import {abrir} from './ses.mjs';
const S=await abrir('escalado-horizontal-y-balanceo'); const w=ms=>S.p.waitForTimeout(ms);
console.log('inicial:',await S.est());
for(let i=0;i<6;i++){ await S.toca('Petición a /users'); await w(700);} await w(1500);
console.log('réplica 6×/users:',await S.est(),'|',await S.med());
await S.p.locator('#maquina .vis-opcion',{hasText:'Compartida'}).first().click(); await w(800); console.log('tras Compartida:',await S.est(),'|',await S.med());
for(let i=0;i<4;i++){ await S.toca('Petición a /users'); await w(700);} await w(1500);
console.log('compartida 4×/users:',await S.est(),'|',await S.med()); await S.foto('r8-a');
// autoescalado
await S.p.locator('#maquina .vis-opcion',{hasText:'Automático'}).first().click(); await w(500);
const sl=S.p.locator('#maquina input[type=range]').first(); await sl.focus(); for(let i=0;i<12;i++) await S.p.keyboard.press('ArrowRight');
await S.btn(/Soltar tráfico/); 
const nserv=()=>S.p.evaluate(()=>[...document.querySelectorAll('#maquina .vis-lienzo [role=button]')].filter(e=>/Servidor|Server|S\d/.test(e.getAttribute('aria-label')||'')).length);
for(let t=0;t<8;t++){ await w(2500); console.log('t='+(t+1)*2.5,'servers',await nserv(),'|',(await S.est()).slice(0,170),'|',await S.med()); }
await S.foto('r8-b'); console.log(S.errs); await S.b.close();

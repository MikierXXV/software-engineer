import {abrir} from './ses.mjs';
const id=process.argv[2]; const S=await abrir(id); const w=ms=>S.p.waitForTimeout(ms);
const prep=process.argv[3]; // botón que dispara la pregunta (regex)
await S.btn(/^\s*Reto/); await w(500); console.log('RETO ON:',await S.est()); console.log(await S.items());
if(prep){ await S.btn(new RegExp(prep)); await w(2000); console.log('PREGUNTA:',await S.est()); console.log(await S.items()); await S.foto('r-'+id+'-q'); 
 console.log(await S.p.evaluate(()=>[...document.querySelectorAll('#maquina button')].filter(b=>b.getBoundingClientRect().width>0).map(b=>(b.textContent.trim()||b.getAttribute('aria-label')).slice(0,40)).join(' · ')));}
console.log(S.errs); await S.fin();

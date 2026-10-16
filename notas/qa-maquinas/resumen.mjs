import fs from 'node:fs'; const id=process.argv[2]; const full=process.argv[3]; const j=JSON.parse(fs.readFileSync(`crawl-${id}.json`));
for(const [k,v] of Object.entries(j)){ console.log('==',k,'h1=',v.info.h1,'errs=',v.errs.length?v.errs:'-','med0=',v.medInicial.length?v.medInicial:'-');
 if(k==='es-claro-1440'||k==='en-oscuro-390'){console.log(' btns:',v.info.btns.join(' · '));console.log(' medidores:',v.info.medidores.join(' | '));}
 for(const p of v.pasos){ const prob=(p.problemas||[]); if(full&&(k==='es-claro-1440'||k==='en-oscuro-390')||prob.length) console.log(' ',p.i,(full&&(k==='es-claro-1440'||k==='en-oscuro-390'))?p.estado?.slice(0,230)+' || '+p.med:'', prob.length?'PROBLEMAS '+prob.join('; '):''); } }

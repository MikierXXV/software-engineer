import {abrir} from './ses.mjs';
const poll=async(S,n=8,dt=400)=>{let last='',o=[];for(let i=0;i<n;i++){const e=(await S.est()).replace(/^Tu turno: estás tocando tú/,'');if(e!==last){o.push(e.slice(0,230));last=e;}await S.p.waitForTimeout(dt);}return o.join('  ->  ');};
{const S=await abrir('grafos-bfs-y-dfs'); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reto/); await w(300); await S.btn(/Visitar el siguiente/); await w(1500);
 await S.toca('Nodo B'); console.log('G wrong B:',await poll(S));
 await S.btn(/Visitar el siguiente/); await w(1500); await S.toca('Nodo B'); console.log('G right B:',await poll(S)); console.log(await S.med()); console.log(S.errs); await S.b.close();}
{const S=await abrir('algoritmos-de-ordenacion'); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reto/); await w(300); await S.btn(/^\s*Siguiente paso/); await w(1500);
 await S.toca('Posición 3'); console.log('O wrong pos3:',await poll(S,10));
 await S.btn(/^\s*Siguiente paso/); await w(1500); console.log(await S.est());
 await S.toca('Posición 4'); console.log('O pos4:',await poll(S,10)); console.log(S.errs); await S.b.close();}
{const S=await abrir('busqueda-binaria'); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reto/); await w(300); await S.btn(/^\s*Siguiente paso/); await w(1500);
 await S.toca('mitad izquierda'); console.log('B wrong:',await poll(S,8));
 await S.btn(/^\s*Siguiente paso/); await w(1500); await S.toca('mitad derecha'); console.log('B right?:',await poll(S,8)); console.log(S.errs); await S.b.close();}
{const S=await abrir('recursividad'); const w=ms=>S.p.waitForTimeout(ms);
 await S.btn(/^\s*Reto/); await w(300); for(let i=0;i<5;i++){await S.btn(/^\s*Llamar/); await w(1100);} console.log('R tras 5 llamadas:',await S.est(), await S.med());
 await S.btn(/^\s*Devolver/); await w(1500); console.log('R devolver:',await poll(S,6)); console.log((await S.items()).join(' | ')); await S.foto('r6-rec'); console.log(S.errs); await S.b.close();}

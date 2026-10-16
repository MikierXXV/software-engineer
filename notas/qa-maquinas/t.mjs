import { chromium } from 'playwright';
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900}});await ctx.addInitScript(()=>{localStorage.setItem('idioma','en')});const p=await ctx.newPage();
await p.goto('http://localhost:4173/#/');await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n,o=[];while(n=w.nextNode()){if(/86 conceptos|86 software/.test(n.textContent)){const e=n.parentElement;const r=e.getBoundingClientRect();o.push([e.textContent.slice(0,80),e.tagName,e.className,r.width,r.height,getComputedStyle(e).visibility,!!e.closest('[hidden]'),e.closest('[aria-hidden]')?.tagName,e.closest('footer,header')?.tagName])}}return o}));
await b.close();

import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 900 } });
p.on('console', (m) => console.log('C', m.type(), m.text()));
p.on('pageerror', (e) => console.log('E', e.message));
await p.goto('http://localhost:4173/#/c/' + (process.argv[2] ?? 'escalado-horizontal-y-balanceo'));
await p.waitForTimeout(3000);
console.log(await p.evaluate(() => document.body.innerText.slice(0, 300)));
await b.close();

// Stat Row block: the figures are a description list, each change says its direction in text as well as with an icon,
// the group is named by its heading, and the block passes axe in light and dark on its block page and on the
// dashboard guide. The block is static, so the scenario checks structure and text, not interaction.
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);

export async function run({page,baseURL,navigate,settle,resetBrowser}){
 const assert=(value,message)=>{if(!value)throw new Error(message);};
 const axe=await readFile(require.resolve('axe-core/axe.min.js'),'utf8');
 async function audit(label){
  await settle();
  await page.evaluate(source=>{if(window.axe)return;const s=document.createElement('script');s.textContent=source;document.head.append(s);},axe);
  const violations=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag22aa']}});return r.violations.map(v=>v.id);});
  assert(violations.length===0,`${label}: axe violations ${violations.join(', ')}`);
 }
 const summary=()=>page.evaluate(()=>{const list=document.querySelector('[data-slot=stat-row-block] [data-slot=stat-row]');if(!list)return null;return {
  tag:list.tagName,
  items:list.querySelectorAll('[data-slot=stat-row-item]').length,
  directions:[...list.querySelectorAll('[data-slot=stat-row-change]')].map(el=>el.dataset.direction),
  first:list.querySelector('[data-slot=stat-row-change]')?.textContent.replace(/\s+/g,' ').trim(),
  named:document.querySelector('[data-slot=stat-row-block]').getAttribute('aria-labelledby')===document.querySelector('[data-slot=stat-row-block] h2, [data-slot=stat-row-block] h3')?.id,
 };});

 await resetBrowser();
 await navigate(`${baseURL}/blocks/stat-row/`);
 const block=await summary();
 assert(block&&block.tag==='DL','Stat Row is not a description list');
 assert(block.items===4,`Expected four figures, found ${block.items}`);
 assert(JSON.stringify(block.directions)==='["up","flat","down"]','Change directions are not read from the data');
 assert(block.first.startsWith('Up: +12%'),`Direction is not announced in text: "${block.first}"`);
 assert(block.named,'The group is not named by its heading');
 await audit('stat-row block light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('stat-row block dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');

 await resetBrowser();
 await navigate(`${baseURL}/docs/dashboard-patterns/`);
 const guide=await summary();
 assert(guide&&guide.items===4,'The dashboard guide does not render the Stat Row block');
 await audit('dashboard guide light');
}

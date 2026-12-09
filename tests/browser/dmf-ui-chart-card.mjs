// Chart Card block: the card is named by its heading and described by its description, the chart is an image with the
// author's accessible name, the figures are also available in a data table, and the block passes axe in light and dark
// on its block page and on the dashboard guide.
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
 const summary=()=>page.evaluate(()=>{
  const card=document.querySelector('[data-slot=chart-card-block]');
  if(!card)return null;
  const title=document.getElementById(card.getAttribute('aria-labelledby'));
  const description=document.getElementById(card.getAttribute('aria-describedby'));
  const chart=card.querySelector('[data-slot=chart]');
  const image=card.querySelector('svg[role=img]');
  return {
   headingTag:title?.tagName,
   title:title?.textContent.trim(),
   description:description?.textContent.trim(),
   chartName:image?.getAttribute('aria-label'),
   chartPresent:!!chart,
   tableRows:card.querySelectorAll('details table tbody tr').length,
   footerLink:card.querySelector('[data-slot=card-footer] a')?.getAttribute('href')??null,
  };
 });

 await resetBrowser();
 await navigate(`${baseURL}/blocks/chart-card/`);
 const block=await summary();
 assert(block,'The Chart Card block does not render on its block page');
 assert(block.headingTag==='H2','The Chart Card heading is not a level-two heading');
 assert(block.title==='Orders by week','The Chart Card heading text is wrong');
 assert(block.description==='Completed and returned orders, December.','The Chart Card description is not linked');
 assert(block.chartName==='Orders by week, completed and returned','The chart does not carry the authored accessible name');
 assert(block.chartPresent,'The Chart Card does not render its chart');
 assert(block.tableRows===5,`Expected five data rows, found ${block.tableRows}`);
 assert(block.footerLink==='/docs/dashboard-patterns/','The footer slot did not render its link');
 await audit('chart-card block light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('chart-card block dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');

 await resetBrowser();
 await navigate(`${baseURL}/docs/dashboard-patterns/`);
 const guide=await page.evaluate(()=>document.querySelector('[data-slot=chart-card-block]')?.getAttribute('aria-labelledby')??null);
 assert(guide==='dashboard-orders-chart-title','The dashboard guide does not render the Chart Card block');
 await audit('dashboard guide with chart card light');
}

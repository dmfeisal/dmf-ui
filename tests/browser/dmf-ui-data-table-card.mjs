// Data Table Card block: the card is named by its heading and described by its description, the table has its caption,
// numeric columns align right, status values are badges, the footer slot renders, and the block passes axe in light and
// dark on its block page and on the dashboard guide.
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
  const card=document.querySelector('[data-slot=data-table-card-block]');
  if(!card)return null;
  const title=document.getElementById(card.getAttribute('aria-labelledby'));
  const description=document.getElementById(card.getAttribute('aria-describedby'));
  const table=card.querySelector('table');
  const headers=[...card.querySelectorAll('thead th')];
  const body=[...card.querySelectorAll('tbody tr')];
  const lastCells=body[0]?[...body[0].querySelectorAll('td')]:[];
  return {
   headingTag:title?.tagName,
   title:title?.textContent.trim(),
   description:description?.textContent.trim(),
   caption:table?.querySelector('caption')?.textContent.trim(),
   headerCount:headers.length,
   rowCount:body.length,
   numericRightAligned:lastCells[2]?.classList.contains('text-right')??false,
   statusIsBadge:!!lastCells[1]?.querySelector('[data-variant]'),
   footerLink:card.querySelector('[data-slot=card-footer] a')?.getAttribute('href')??null,
  };
 });

 await resetBrowser();
 await navigate(`${baseURL}/blocks/data-table-card/`);
 const block=await summary();
 assert(block,'The Data Table Card block does not render on its block page');
 assert(block.headingTag==='H2','The Data Table Card heading is not a level-two heading');
 assert(block.title==='Recent orders','The Data Table Card heading text is wrong');
 assert(block.description==='The latest orders, newest first.','The Data Table Card description is not linked');
 assert(block.caption==='Recent orders','The table caption is missing or wrong');
 assert(block.headerCount===3,`Expected three column headings, found ${block.headerCount}`);
 assert(block.rowCount===3,`Expected three rows, found ${block.rowCount}`);
 assert(block.numericRightAligned,'The numeric column is not right-aligned');
 assert(block.statusIsBadge,'The status column does not render badges');
 assert(block.footerLink==='/docs/dashboard-patterns/','The footer slot did not render its link');
 await audit('data-table-card block light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('data-table-card block dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');

 await resetBrowser();
 await navigate(`${baseURL}/docs/dashboard-patterns/`);
 const guide=await page.evaluate(()=>document.querySelector('[data-slot=data-table-card-block]')?.getAttribute('aria-labelledby')??null);
 assert(guide==='dashboard-recent-orders-title','The dashboard guide does not render the Data Table Card block');
 await audit('dashboard guide with data table card light');
}

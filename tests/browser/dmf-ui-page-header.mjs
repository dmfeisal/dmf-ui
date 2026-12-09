// Page Header block: the header is a section named by its heading and described by its description, the period label
// renders, the actions slot renders its buttons in order, and the block passes axe in light and dark on its block page
// and on the dashboard guide.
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
  const header=document.querySelector('[data-slot=page-header-block]');
  if(!header)return null;
  const title=document.getElementById(header.getAttribute('aria-labelledby'));
  const description=document.getElementById(header.getAttribute('aria-describedby'));
  const buttons=[...header.querySelectorAll('[data-slot=page-header-actions] button')];
  return {
   headingTag:title?.tagName,
   title:title?.textContent.trim(),
   description:description?.textContent.trim(),
   period:header.querySelector('[data-slot=page-header-period]')?.textContent.trim()??null,
   actions:buttons.map(button=>button.textContent.trim()),
   firstVariant:buttons[0]?.dataset.variant??null,
  };
 });

 await resetBrowser();
 await navigate(`${baseURL}/blocks/page-header/`);
 const block=await summary();
 assert(block,'The Page Header block does not render on its block page');
 assert(block.headingTag==='H2','The Page Header heading is not a level-two heading');
 assert(block.title==='Orders','The Page Header heading text is wrong');
 assert(block.description==='Every order placed in your shop.','The Page Header description is not linked');
 assert(block.period==='1 to 7 December 2026','The Page Header period label is missing or wrong');
 assert(block.actions.length===2&&block.actions[0]==='Export'&&block.actions[1]==='New order','The actions slot does not render its buttons in order');
 assert(block.firstVariant==='outline','The first action does not keep its outline variant');
 await audit('page-header block light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('page-header block dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');

 await resetBrowser();
 await navigate(`${baseURL}/docs/dashboard-patterns/`);
 const guide=await page.evaluate(()=>document.querySelector('[data-slot=page-header-block]')?.getAttribute('aria-labelledby')??null);
 assert(guide==='dashboard-header-title','The dashboard guide does not render the Page Header block');
 await audit('dashboard guide with page header light');
}

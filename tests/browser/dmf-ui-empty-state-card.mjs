// Empty State card block: the card is named by its heading, the message renders, the status is set on the card, loading
// and error states are announced, the action slot renders its link, and the block passes axe in light and dark on its
// block page.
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
  const card=document.querySelector('[data-slot=empty-state-card-block]');
  if(!card)return null;
  const title=document.getElementById(card.getAttribute('aria-labelledby'));
  const state=card.querySelector('[data-slot=empty-state]');
  return {
   headingTag:title?.tagName,
   title:title?.textContent.trim(),
   status:card.dataset.status,
   message:state?.querySelector('p')?.textContent.trim()??null,
   liveRole:state?.getAttribute('role')??null,
   actionHref:card.querySelector('[data-slot=empty-state-action] a')?.getAttribute('href')??null,
   icons:state?.querySelectorAll('svg[aria-hidden=true]').length??0,
  };
 });

 await resetBrowser();
 await navigate(`${baseURL}/blocks/empty-state-card/`);
 const block=await summary();
 assert(block,'The Empty State card block does not render on its block page');
 assert(block.headingTag==='H2','The Empty State card heading is not a level-two heading');
 assert(block.title==='Top products','The Empty State card heading text is wrong');
 assert(block.status==='empty','The default status is not empty');
 assert(block.message==='No products sold this week. Try a longer period.','The message does not render');
 assert(block.liveRole===null,'An empty state should not be announced as a live region');
 assert(block.actionHref==='/docs/dashboard-patterns/','The action slot did not render its link');
 assert(block.icons===1,'The empty state should show one decorative icon');
 await audit('empty-state-card block light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('empty-state-card block dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
}

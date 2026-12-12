// Sidebar block: the navigation is named by its label, each group is labelled, exactly one link is the current page,
// disabled items are not links, badges render, and the block passes axe in light and dark on its block page.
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
  const nav=document.querySelector('[data-slot=sidebar-block]');
  if(!nav)return null;
  const groups=[...nav.querySelectorAll('[data-slot=sidebar-block-group]')];
  const items=[...nav.querySelectorAll('[data-slot=sidebar-block-item]')];
  return {
   navLabel:nav.getAttribute('aria-label'),
   tagName:nav.tagName,
   groupLabels:groups.map(g=>document.getElementById(g.querySelector('ul').getAttribute('aria-labelledby'))?.textContent.trim()??null),
   currentLinks:nav.querySelectorAll('a[aria-current="page"]').length,
   currentText:nav.querySelector('a[aria-current="page"]')?.textContent.trim()??null,
   disabledAsLink:[...items].some(i=>i.getAttribute('aria-disabled')==='true'&&i.tagName==='A'),
   disabledCount:items.filter(i=>i.getAttribute('aria-disabled')==='true').length,
   badge:nav.querySelector('[data-slot=sidebar-block-badge]')?.textContent.trim()??null,
   itemCount:items.length,
  };
 });

 await resetBrowser();
 await navigate(`${baseURL}/blocks/sidebar-block/`);
 const block=await summary();
 assert(block,'The Sidebar block does not render on its block page');
 assert(block.tagName==='NAV','The Sidebar block is not a navigation landmark');
 assert(block.navLabel==='Dashboard','The Sidebar block navigation label is wrong');
 assert(block.groupLabels.length===2&&block.groupLabels[0]==='Overview'&&block.groupLabels[1]==='Shop','The Sidebar block groups are not labelled');
 assert(block.currentLinks===1&&block.currentText==='Home','Exactly one link should be the current page');
 assert(block.disabledCount===1&&!block.disabledAsLink,'A disabled item must render as a non-link');
 assert(block.badge==='12','The badge count does not render');
 assert(block.itemCount===4,'The Sidebar block should render four items');
 await audit('sidebar-block block light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('sidebar-block block dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
}

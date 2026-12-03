// M17 menus and scroll area: Menubar and Context Menu keyboard and pointer behaviour, the scroll region, and axe on
// their docs pages in light and dark. Right-click is dispatched as a contextmenu event so the same script runs on
// every browser adapter.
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
 const menuState=()=>page.evaluate(()=>[...document.querySelectorAll('#docs-menubar [data-dmf-dropdown-menu]')].map(menu=>menu.querySelector('[data-slot="dropdown-menu-trigger"]')?.getAttribute('aria-expanded')));

 await resetBrowser();
 await navigate(`${baseURL}/components/menubar/`);
 await audit('menubar light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('menubar dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 await page.click('#docs-menubar [data-menubar-part="trigger"]');
 await settle();
 assert((await menuState())[0]==='true','Clicking File did not open its menu');
 await page.keyboard.press('ArrowRight');await settle();
 assert(JSON.stringify(await menuState())==='["false","true"]','ArrowRight did not move the open menu to Edit');
 await page.keyboard.press('ArrowLeft');await settle();
 assert(JSON.stringify(await menuState())==='["true","false"]','ArrowLeft did not return to File');
 await page.keyboard.press('Escape');await settle();
 assert(JSON.stringify(await menuState())==='["false","false"]','Escape did not close the menu');
 assert(await page.evaluate(()=>document.activeElement?.getAttribute('data-menubar-part')==='trigger'),'Focus did not return to the File trigger');

 await navigate(`${baseURL}/components/context-menu/`);
 await audit('context-menu light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('context-menu dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 const point=await page.evaluate(()=>{const r=document.querySelector('#docs-context-menu [data-dmf-context-trigger]').getBoundingClientRect();return {x:Math.round(r.left+40),y:Math.round(r.top+30)};});
 await page.evaluate(({x,y})=>{document.querySelector('#docs-context-menu [data-dmf-context-trigger]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));},point);
 await settle();
 const opened=await page.evaluate(()=>{const c=document.querySelector('[data-slot="dropdown-menu-content"]');return {open:c?.hidden===false,anchorX:document.querySelector('[data-dmf-context-anchor]').style.left};});
 assert(opened.open,'Right-click did not open the context menu');
 assert(opened.anchorX===`${point.x}px`,`Context menu anchored at ${opened.anchorX}, expected ${point.x}px`);
 await page.keyboard.press('Escape');await settle();
 assert(await page.evaluate(()=>document.querySelector('[data-slot="dropdown-menu-content"]')?.hidden!==false),'Escape did not close the context menu');
 await page.focus('#docs-context-menu [data-dmf-context-trigger]');
 await page.keyboard.press('Shift+F10');await settle();
 assert(await page.evaluate(()=>document.querySelector('[data-slot="dropdown-menu-content"]')?.hidden===false),'Shift+F10 did not open the context menu');
 await page.keyboard.press('Escape');await settle();

 await navigate(`${baseURL}/components/scroll-area/`);
 await audit('scroll-area light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('scroll-area dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 assert(await page.evaluate(()=>{const v=document.querySelector('#docs-scroll-area [data-slot="scroll-area-viewport"]');return v&&v.tabIndex===0&&v.getAttribute('role')==='region'&&v.scrollHeight>v.clientHeight;}),'Scroll area viewport is not a focusable, named, overflowing region');
 await resetBrowser();
 console.log('PASS menubar arrow switching and focus return, context menu at the pointer and by keyboard, scroll region focus, light/dark axe');
}

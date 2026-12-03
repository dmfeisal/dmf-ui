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
 const menuState=()=>page.evaluate(()=>[...document.querySelectorAll('#docs-menubar [data-dmf-dropdown-menu]')].map(menu=>menu.querySelector('[data-slot="dropdown-menu-trigger"]')?.getAttribute('aria-expanded')).join(','));
 const contextOpen=()=>page.evaluate(()=>document.querySelector('[data-slot="dropdown-menu-content"]')?.hidden===false);

 await resetBrowser();
 await navigate(`${baseURL}/components/menubar/`);
 await audit('menubar light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('menubar dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 await page.click('#docs-menubar [data-menubar-part="trigger"]');
 await settle();
 assert(await menuState()==='true,false,false','Clicking File did not open its menu');
 await page.keyboard.press('ArrowRight');await settle();
 assert(await menuState()==='false,true,false','ArrowRight did not move the open menu to Edit');
 await page.keyboard.press('ArrowLeft');await settle();
 assert(await menuState()==='true,false,false','ArrowLeft did not return to File');
 await page.keyboard.press('Escape');await settle();
 assert(await menuState()==='false,false,false','Escape did not close the menu');
 assert(await page.evaluate(()=>document.activeElement?.getAttribute('data-menubar-part')==='trigger'),'Focus did not return to the File trigger');
 // Right-to-left: the items run right to left, so ArrowRight moves to the neighbour on the left (here the last menu).
 await page.evaluate(()=>document.querySelector('#docs-menubar').setAttribute('dir','rtl'));
 await page.click('#docs-menubar [data-menubar-part="trigger"]');await settle();
 await page.keyboard.press('ArrowRight');await settle();
 assert(await menuState()==='false,false,true','In a right-to-left menubar ArrowRight did not move to the previous menu');
 await page.keyboard.press('Escape');await settle();
 await page.evaluate(()=>document.querySelector('#docs-menubar').removeAttribute('dir'));

 await navigate(`${baseURL}/components/context-menu/`);
 await audit('context-menu light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('context-menu dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 const point=await page.evaluate(()=>{const r=document.querySelector('#docs-context-menu [data-dmf-context-trigger]').getBoundingClientRect();return {x:Math.round(r.left+40),y:Math.round(r.top+30)};});
 await page.evaluate(({x,y})=>{document.querySelector('#docs-context-menu [data-dmf-context-trigger]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));},point);
 await settle();
 assert(await contextOpen(),'Right-click did not open the context menu');
 const anchored=await page.evaluate(()=>document.querySelector('[data-dmf-context-anchor]').style.left);
 assert(anchored===`${point.x}px`,`Context menu anchored at ${anchored}, expected ${point.x}px`);
 await page.keyboard.press('Escape');await settle();
 assert(!(await contextOpen()),'Escape did not close the context menu');

 // Keyboard open, then Escape: focus returns to the visible area, not the zero-size anchor.
 await page.focus('#docs-context-menu [data-dmf-context-trigger]');
 await page.keyboard.press('Shift+F10');await settle();
 assert(await contextOpen(),'Shift+F10 did not open the context menu');
 await page.keyboard.press('Escape');await settle();
 await settle();
 assert(await page.evaluate(()=>document.activeElement?.hasAttribute('data-dmf-context-trigger')),'Focus did not return to the context area after a keyboard open');

 // A transformed ancestor is a containing block: the menu must still open at the pointer.
 await page.evaluate(()=>{document.querySelector('#docs-context-menu').style.transform='translate(120px,60px)';});await settle();
 const moved=await page.evaluate(()=>{const r=document.querySelector('#docs-context-menu [data-dmf-context-trigger]').getBoundingClientRect();return {x:Math.round(r.left+40),y:Math.round(r.top+30)};});
 await page.evaluate(({x,y})=>{document.querySelector('#docs-context-menu [data-dmf-context-trigger]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));},moved);
 await settle();
 const under=await page.evaluate(()=>{const c=document.querySelector('[data-slot="dropdown-menu-content"]');const r=c.getBoundingClientRect();return {left:Math.round(r.left)};});
 assert(Math.abs(under.left-moved.x)<=2,`Transformed context menu opened at ${under.left}px, pointer at ${moved.x}px`);
 await page.keyboard.press('Escape');await settle();
 await page.evaluate(()=>{document.querySelector('#docs-context-menu').style.transform='';});

 await navigate(`${baseURL}/components/scroll-area/`);
 await audit('scroll-area light');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');await audit('scroll-area dark');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 assert(await page.evaluate(()=>{const v=document.querySelector('#docs-scroll-area [data-slot="scroll-area-viewport"]');return v&&v.tabIndex===0&&v.getAttribute('role')==='region'&&v.scrollHeight>v.clientHeight;}),'Scroll area viewport is not a focusable, named, overflowing region');
 await resetBrowser();
 console.log('PASS menubar arrows (LTR and RTL), focus return; context menu at the pointer, keyboard focus return, transformed containing block; scroll region; light/dark axe');
}

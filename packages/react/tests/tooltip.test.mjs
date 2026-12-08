import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {Tooltip,TooltipContent,TooltipProvider,TooltipTrigger} from '../.test-dist/index.mjs';

function withDom(run){
 const dom = new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test'});
 // React loads a legacy input-event polyfill (for old IE) because JSDOM is not a DOM it recognises at import time. The
 // polyfill calls attachEvent/detachEvent on a focused input; these no-ops let it run without changing what the tests check.
 for(const method of ['attachEvent','detachEvent']) if(!(method in dom.window.HTMLElement.prototype)) Object.defineProperty(dom.window.HTMLElement.prototype,method,{value:()=>{},configurable:true,writable:true});
 const saved = new Map();
 const globals = {window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true};
 for(const [name,value] of Object.entries(globals)){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});}
 return Promise.resolve().then(()=>run(dom)).finally(()=>{for(const [name,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}dom.window.close();});
}

const press = (dom,target,key)=>act(async()=>{target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));});
const pointerEnter = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('pointerover',{bubbles:true,cancelable:true}));});
const pointerLeave = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('pointerout',{bubbles:true,cancelable:true}));});
const wait = ms => act(async()=>{await new Promise(resolve=>setTimeout(resolve,ms));});

function renderTooltip(document,rootProps={},contentProps={},wrapper=null){
 const root = createRoot(document.getElementById('root'));
 const tree = createElement(Tooltip,rootProps,
  createElement(TooltipTrigger,{id:'tip-trigger'},'Refresh'),
  createElement(TooltipContent,contentProps,'Reload the list'));
 return act(async()=>{root.render(wrapper ? wrapper(tree) : tree);}).then(()=>root);
}

const contentEl = document => document.querySelector('[data-slot=tooltip-content]');
const isOpen = document => !contentEl(document).hidden;

test('tooltip is closed by default and the trigger has no description', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document);
 assert.equal(isOpen(document),false);
 assert.equal(document.getElementById('tip-trigger').getAttribute('aria-describedby'),null);
 assert.equal(contentEl(document).getAttribute('role'),'tooltip');
}));

test('hovering opens the tooltip after its delay and describes the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{delay:200});
 const trigger = document.getElementById('tip-trigger');
 await pointerEnter(dom,trigger);
 assert.equal(isOpen(document),false,'not open before the delay has passed');
 await wait(260);
 assert.equal(isOpen(document),true);
 assert.equal(trigger.getAttribute('aria-describedby'),contentEl(document).id);
}));

test('leaving before the delay cancels the opening', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderTooltip(document,{delay:200,onOpenChange:v=>changes.push(v)});
 const trigger = document.getElementById('tip-trigger');
 await pointerEnter(dom,trigger);
 await pointerLeave(dom,trigger);
 await wait(260);
 assert.equal(isOpen(document),false);
 assert.deepEqual(changes,[]);
}));

test('leaving an open tooltip closes it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{delay:0,defaultOpen:true});
 await pointerLeave(dom,document.getElementById('tip-trigger'));
 assert.equal(isOpen(document),false);
}));

test('keyboard focus opens immediately and blur closes', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{delay:300});
 const trigger = document.getElementById('tip-trigger');
 await act(async()=>{trigger.focus();});
 assert.equal(isOpen(document),true,'focus does not wait for the hover delay');
 await act(async()=>{trigger.blur();});
 assert.equal(isOpen(document),false);
}));

test('Escape closes an open tooltip and focus stays on the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{defaultOpen:true});
 const trigger = document.getElementById('tip-trigger');
 await act(async()=>{trigger.focus();});
 await press(dom,trigger,'Escape');
 assert.equal(isOpen(document),false);
 assert.ok(document.activeElement===trigger,'focus stays on the trigger');
}));

test('TooltipProvider sets the delay for its tooltips and a Tooltip can override it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{},{},tree=>createElement(TooltipProvider,{delay:0},tree));
 await pointerEnter(dom,document.getElementById('tip-trigger'));
 assert.equal(isOpen(document),true,'a zero provider delay opens without waiting');
}));

test('a Tooltip delay overrides the provider delay', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{delay:200},{},tree=>createElement(TooltipProvider,{delay:0},tree));
 await pointerEnter(dom,document.getElementById('tip-trigger'));
 assert.equal(isOpen(document),false);
 await wait(260);
 assert.equal(isOpen(document),true);
}));

test('a controlled tooltip follows its open prop', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const changes = [];
 const render = open => act(async()=>{root.render(createElement(Tooltip,{open,delay:0,onOpenChange:v=>changes.push(v)},
  createElement(TooltipTrigger,{id:'tip-trigger'},'Refresh'),
  createElement(TooltipContent,null,'Reload')));});
 await render(false);
 await pointerEnter(dom,document.getElementById('tip-trigger'));
 assert.deepEqual(changes,[true]);
 assert.equal(isOpen(document),false,'the host has not changed open yet');
 await render(true);
 assert.equal(isOpen(document),true);
}));

test('the tooltip is placed with side and align', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTooltip(document,{defaultOpen:true},{side:'bottom',align:'start',sideOffset:6});
 const content = contentEl(document);
 assert.equal(content.dataset.side,'bottom');
 assert.equal(content.style.top,'100%');
 assert.equal(content.style.marginTop,'6px');
 assert.equal(content.style.left,'0px');
}));

test('a negative delay and parts outside Tooltip are rejected', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const originalError = console.error;
 console.error = () => {};
 try{
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(Tooltip,{delay:-1},createElement(TooltipTrigger,null,'x')));}),
   /delay of zero or more/
  );
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(TooltipTrigger,null,'Orphan'));}),
   /inside Tooltip/
  );
 } finally {
  console.error = originalError;
 }
}));

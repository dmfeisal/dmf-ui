import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {Popover,PopoverContent,PopoverDescription,PopoverHeader,PopoverTitle,PopoverTrigger} from '../.test-dist/index.mjs';

function withDom(run){
 const dom = new JSDOM('<!doctype html><div id="root"></div><button id="outside">Outside</button><input id="beyond" aria-label="Beyond">',{url:'https://example.test'});
 // React loads a legacy input-event polyfill (for old IE) because JSDOM is not a DOM it recognises at import time. The
 // polyfill calls attachEvent/detachEvent on a focused input; these no-ops let it run without changing what the tests check.
 for(const method of ['attachEvent','detachEvent']) if(!(method in dom.window.HTMLElement.prototype)) Object.defineProperty(dom.window.HTMLElement.prototype,method,{value:()=>{},configurable:true,writable:true});
 const saved = new Map();
 const globals = {window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true};
 for(const [name,value] of Object.entries(globals)){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});}
 return Promise.resolve().then(()=>run(dom)).finally(()=>{for(const [name,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}dom.window.close();});
}

const press = (dom,target,key)=>act(async()=>{target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));});
const click = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true,cancelable:true}));});
const pointerDown = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('pointerdown',{bubbles:true,cancelable:true}));});
const focusOut = (dom,target,relatedTarget)=>act(async()=>{target.dispatchEvent(new dom.window.FocusEvent('focusout',{bubbles:true,relatedTarget}));});

function renderPopover(document,rootProps={},contentProps={},{withTitle=true,withDescription=true}={}){
 const root = createRoot(document.getElementById('root'));
 return act(async()=>{root.render(createElement(Popover,rootProps,
  createElement(PopoverTrigger,{id:'pop-trigger'},'Filters'),
  createElement(PopoverContent,contentProps,
   createElement(PopoverHeader,null,
    withTitle ? createElement(PopoverTitle,null,'Filters') : null,
    withDescription ? createElement(PopoverDescription,null,'Narrow the results.') : null),
   createElement('input',{id:'first',type:'text','aria-label':'Price'}),
   createElement('button',{id:'second',type:'button'},'Apply'))));
 }).then(()=>root);
}

const contentEl = document => document.querySelector('[data-slot=popover-content]');
const isOpen = document => !contentEl(document).hidden;

test('popover is closed by default and the trigger reports it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderPopover(document);
 const trigger = document.getElementById('pop-trigger');
 assert.equal(isOpen(document),false);
 assert.equal(trigger.getAttribute('aria-expanded'),'false');
 assert.equal(trigger.getAttribute('aria-haspopup'),'dialog');
 assert.equal(trigger.getAttribute('aria-controls'),null);
}));

test('clicking the trigger opens the popover, links it to the trigger and moves focus into it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderPopover(document);
 const trigger = document.getElementById('pop-trigger');
 await click(dom,trigger);
 const content = contentEl(document);
 assert.equal(isOpen(document),true);
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(trigger.getAttribute('aria-controls'),content.id);
 assert.ok(document.activeElement===document.getElementById('first'), 'focus moves to the first focusable element');
}));

test('clicking the trigger again closes the popover', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderPopover(document,{onOpenChange:v=>changes.push(v)});
 const trigger = document.getElementById('pop-trigger');
 await click(dom,trigger);
 await click(dom,trigger);
 assert.deepEqual(changes,[true,false]);
 assert.equal(isOpen(document),false);
}));

test('the popover is named by its title and described by its description while open', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderPopover(document,{defaultOpen:true});
 const content = contentEl(document);
 assert.equal(document.getElementById(content.getAttribute('aria-labelledby')).textContent,'Filters');
 assert.equal(document.getElementById(content.getAttribute('aria-describedby')).textContent,'Narrow the results.');
 assert.equal(content.getAttribute('role'),'dialog');
}));

test('a popover without a title or description has no dangling labelling references', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderPopover(document,{defaultOpen:true},{},{withTitle:false,withDescription:false});
 assert.equal(contentEl(document).getAttribute('aria-labelledby'),null);
 assert.equal(contentEl(document).getAttribute('aria-describedby'),null);
}));

test('Escape closes the popover and returns focus to the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderPopover(document,{defaultOpen:true,onOpenChange:v=>changes.push(v)});
 const second = document.getElementById('second');
 second.focus();
 await press(dom,second,'Escape');
 assert.deepEqual(changes,[false]);
 assert.equal(isOpen(document),false);
 assert.ok(document.activeElement===document.getElementById('pop-trigger'), 'focus returns to the trigger');
}));

test('Escape keeps the popover open when closeOnEscape is off', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderPopover(document,{defaultOpen:true,closeOnEscape:false,onOpenChange:v=>changes.push(v)});
 await press(dom,document.getElementById('second'),'Escape');
 assert.deepEqual(changes,[]);
 assert.equal(isOpen(document),true);
}));

test('a pointer press outside the popover closes it; one inside does not', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderPopover(document,{defaultOpen:true,onOpenChange:v=>changes.push(v)});
 await pointerDown(dom,document.getElementById('second'));
 assert.deepEqual(changes,[],'a press inside the popover is ignored');
 await pointerDown(dom,document.getElementById('outside'));
 assert.deepEqual(changes,[false]);
 assert.equal(isOpen(document),false);
}));

test('outside clicks keep the popover open when closeOnClickOutside is off', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderPopover(document,{defaultOpen:true,closeOnClickOutside:false,onOpenChange:v=>changes.push(v)});
 await pointerDown(dom,document.getElementById('outside'));
 assert.deepEqual(changes,[]);
 assert.equal(isOpen(document),true);
}));

test('focus moving outside the popover closes it, and focus moving within does not', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderPopover(document,{defaultOpen:true,onOpenChange:v=>changes.push(v)});
 await focusOut(dom,document.getElementById('first'),document.getElementById('second'));
 assert.deepEqual(changes,[],'focus staying inside does not close');
 await focusOut(dom,document.getElementById('second'),document.getElementById('beyond'));
 assert.deepEqual(changes,[false]);
}));

test('a controlled popover stays open until its host changes open', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const changes = [];
 const render = open => act(async()=>{root.render(createElement(Popover,{open,onOpenChange:v=>changes.push(v)},
  createElement(PopoverTrigger,{id:'pop-trigger'},'Filters'),
  createElement(PopoverContent,null,createElement('button',{id:'only',type:'button'},'Only'))));});
 await render(true);
 assert.equal(isOpen(document),true);
 await pointerDown(dom,document.getElementById('outside'));
 assert.deepEqual(changes,[false]);
 assert.equal(isOpen(document),true,'the host has not changed open yet');
 await render(false);
 assert.equal(isOpen(document),false);
}));

test('side and align place the content against the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderPopover(document,{defaultOpen:true},{side:'top',align:'end',sideOffset:8});
 const content = contentEl(document);
 assert.equal(content.dataset.side,'top');
 assert.equal(content.dataset.align,'end');
 assert.equal(content.style.bottom,'100%');
 assert.equal(content.style.marginBottom,'8px');
 assert.equal(content.style.right,'0px');
}));

test('parts need a Popover ancestor', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const originalError = console.error;
 console.error = () => {};
 try{
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(PopoverTrigger,null,'Orphan'));}),
   /inside Popover/
  );
 } finally {
  console.error = originalError;
 }
}));

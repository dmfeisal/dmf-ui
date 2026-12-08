import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {Dialog,DialogClose,DialogContent,DialogDescription,DialogFooter,DialogTitle,DialogTrigger} from '../.test-dist/index.mjs';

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

const press = (dom,target,key,init={})=>act(async()=>{target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...init}));});
const click = (dom,target,init={})=>act(async()=>{target.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true,cancelable:true,...init}));});
const cancel = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('cancel',{cancelable:true}));});

function renderDialog(document,rootProps={},{showFooterClose=false,contentProps={},withTitle=true,withDescription=true}={}){
 const root = createRoot(document.getElementById('root'));
 return act(async()=>{root.render(createElement(Dialog,rootProps,
  createElement(DialogTrigger,{id:'open-trigger'},'Open settings'),
  createElement(DialogContent,contentProps,
   withTitle ? createElement(DialogTitle,null,'Settings') : null,
   withDescription ? createElement(DialogDescription,null,'Change your preferences.') : null,
   createElement('input',{id:'first',type:'text','aria-label':'Name'}),
   createElement('button',{id:'middle',type:'button'},'Save'),
   createElement('button',{id:'last',type:'button'},'Apply'),
   createElement(DialogFooter,{showCloseButton:showFooterClose}))));
 }).then(()=>root);
}

const dialogEl = document => document.querySelector('[data-slot=dialog-content]');
const isOpen = document => dialogEl(document).hasAttribute('open');

test('dialog is closed by default and the trigger reports it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderDialog(document);
 const trigger = document.getElementById('open-trigger');
 assert.equal(isOpen(document),false);
 assert.equal(trigger.getAttribute('aria-expanded'),'false');
 assert.equal(trigger.getAttribute('aria-controls'),null,'aria-controls is only set while open');
 assert.equal(trigger.getAttribute('aria-haspopup'),'dialog');
 // The title is registered while mounted, so a closed dialog already names it; a hidden dialog is not read.
 assert.equal(document.getElementById(dialogEl(document).getAttribute('aria-labelledby')).textContent,'Settings');
}));

test('opening labels the dialog with its title and description and moves focus inside', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderDialog(document);
 const trigger = document.getElementById('open-trigger');
 trigger.focus();
 await click(dom,trigger);
 const content = dialogEl(document);
 assert.equal(isOpen(document),true);
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(trigger.getAttribute('aria-controls'),content.id);
 assert.equal(document.getElementById(content.getAttribute('aria-labelledby')).textContent,'Settings');
 assert.equal(document.getElementById(content.getAttribute('aria-describedby')).textContent,'Change your preferences.');
 assert.ok(document.activeElement?.id==='first', 'focus moves to the first focusable element');
}));

test('a dialog without a title or description has no dangling labelling references', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderDialog(document,{defaultOpen:true},{withTitle:false,withDescription:false});
 const content = dialogEl(document);
 assert.equal(content.getAttribute('aria-labelledby'),null);
 assert.equal(content.getAttribute('aria-describedby'),null);
}));

test('the close button closes the dialog, reports it and returns focus to the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderDialog(document,{onOpenChange:v=>changes.push(v)});
 const trigger = document.getElementById('open-trigger');
 trigger.focus();
 await click(dom,trigger);
 await click(dom,document.querySelector('[data-slot=dialog-content] > [data-slot=dialog-close]'));
 assert.equal(isOpen(document),false);
 assert.deepEqual(changes,[true,false]);
 assert.ok(document.activeElement===trigger, 'focus returns to the element that opened the dialog');
}));

test('Escape (the native cancel event) closes the dialog when closeOnEscape is on, and not when off', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderDialog(document,{defaultOpen:true,onOpenChange:v=>changes.push(v)});
 await cancel(dom,dialogEl(document));
 assert.deepEqual(changes,[false]);
 assert.equal(isOpen(document),false);
}));

test('a host can keep the dialog open on Escape by turning closeOnEscape off', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderDialog(document,{defaultOpen:true,closeOnEscape:false,onOpenChange:v=>changes.push(v)});
 const event = new dom.window.Event('cancel',{cancelable:true});
 await act(async()=>{dialogEl(document).dispatchEvent(event);});
 assert.equal(event.defaultPrevented,true,'the native cancel is prevented');
 assert.deepEqual(changes,[]);
 assert.equal(isOpen(document),true);
}));

test('a click outside the dialog box closes it when closeOnBackdropClick is on', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderDialog(document,{defaultOpen:true,onOpenChange:v=>changes.push(v)});
 // jsdom reports an empty box, so any point off the origin is outside it.
 await click(dom,dialogEl(document),{clientX:-10,clientY:-10});
 assert.deepEqual(changes,[false]);
}));

test('a click on content inside the dialog does not close it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderDialog(document,{defaultOpen:true,onOpenChange:v=>changes.push(v)});
 await click(dom,document.getElementById('middle'),{clientX:-10,clientY:-10});
 assert.deepEqual(changes,[],'a click on content does not count as a backdrop click');
 assert.equal(isOpen(document),true);
}));

test('backdrop closing can be turned off', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 await renderDialog(document,{defaultOpen:true,closeOnBackdropClick:false,onOpenChange:v=>changes.push(v)});
 await click(dom,dialogEl(document),{clientX:-10,clientY:-10});
 assert.deepEqual(changes,[]);
 assert.equal(isOpen(document),true);
}));

test('Tab and Shift+Tab stay inside the open dialog', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderDialog(document,{defaultOpen:true});
 const first = document.getElementById('first');
 // The close (x) button is rendered after the content, so it is the last tab stop in the dialog.
 const last = document.querySelector('[data-slot=dialog-content] > [data-slot=dialog-close]');
 last.focus();
 const forward = new dom.window.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true});
 await act(async()=>{last.dispatchEvent(forward);});
 assert.equal(forward.defaultPrevented,true,'Tab from the last control is handled by the trap');
 assert.ok(document.activeElement===first, 'Tab from the last control wraps to the first');
 const backward = new dom.window.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true});
 await act(async()=>{first.dispatchEvent(backward);});
 assert.equal(backward.defaultPrevented,true,'Shift+Tab from the first control is handled by the trap');
 assert.ok(document.activeElement===last, 'Shift+Tab from the first control wraps to the last');
}));

test('a Tab between two inner controls is left to the browser', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderDialog(document,{defaultOpen:true});
 const middle = document.getElementById('middle');
 middle.focus();
 const event = new dom.window.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true});
 await act(async()=>{middle.dispatchEvent(event);});
 assert.equal(event.defaultPrevented,false,'the trap only intervenes at the ends of the dialog');
 assert.ok(document.activeElement===middle, 'focus is not moved by the trap');
}));

test('footer close button closes the dialog', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderDialog(document,{defaultOpen:true},{showFooterClose:true});
 const footerClose = document.querySelector('[data-slot=dialog-footer] [data-slot=dialog-close]');
 assert.equal(footerClose.textContent,'Close');
 await click(dom,footerClose);
 assert.equal(isOpen(document),false);
}));

test('a controlled dialog stays open until its host changes open', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const changes = [];
 const render = open => act(async()=>{root.render(createElement(Dialog,{open,onOpenChange:v=>changes.push(v)},
  createElement(DialogContent,null,createElement('button',{id:'only',type:'button'},'Only'))));});
 await render(true);
 assert.equal(isOpen(document),true);
 await click(dom,document.getElementById('only'));
 await cancel(dom,dialogEl(document));
 assert.deepEqual(changes,[false]);
 assert.equal(isOpen(document),true,'the host has not changed open yet');
 await render(false);
 assert.equal(isOpen(document),false);
}));

test('parts need a Dialog ancestor', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const originalError = console.error;
 console.error = () => {};
 try{
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(DialogTrigger,null,'Orphan'));}),
   /inside Dialog/
  );
 } finally {
  console.error = originalError;
 }
}));

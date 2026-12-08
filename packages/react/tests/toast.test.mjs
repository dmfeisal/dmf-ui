import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {ToastTitle,Toaster,createToastManager,toast} from '../.test-dist/index.mjs';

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

const click = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true,cancelable:true}));});
const pointerOver = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('pointerover',{bubbles:true,cancelable:true}));});
const pointerOut = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('pointerout',{bubbles:true,cancelable:true}));});
const wait = ms => act(async()=>{await new Promise(resolve=>setTimeout(resolve,ms));});

function renderToaster(document,props={}){
 const root = createRoot(document.getElementById('root'));
 return act(async()=>{root.render(createElement(Toaster,props));}).then(()=>root);
}

const toastEls = document => Array.from(document.querySelectorAll('[data-slot=toast]'));
const addToast = (manager,input)=>act(async()=>{manager.add(input);});

test('the toaster renders a labelled region with no toasts until one is added', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 const region = document.querySelector('[data-slot=toast-viewport]');
 assert.equal(region.tagName,'SECTION');
 assert.equal(region.getAttribute('aria-label'),'Notifications');
 assert.equal(toastEls(document).length,0);
}));

test('adding a toast shows its title and announces it as status', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{title:'Saved',description:'Your changes are in.',duration:0});
 const [item] = toastEls(document);
 assert.equal(item.getAttribute('role'),'status');
 assert.equal(item.dataset.type,'default');
 assert.equal(item.querySelector('[data-slot=toast-title]').textContent,'Saved');
 assert.equal(item.querySelector('[data-slot=toast-description]').textContent,'Your changes are in.');
}));

test('an error toast is announced as an alert', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{type:'error',title:'Upload failed',duration:0});
 assert.equal(toastEls(document)[0].getAttribute('role'),'alert');
}));

test('the close button removes its toast only', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{title:'First',duration:0});
 await addToast(manager,{title:'Second',duration:0});
 const [first] = toastEls(document);
 await click(dom,first.querySelector('[data-slot=toast-close]'));
 const remaining = toastEls(document);
 assert.equal(remaining.length,1);
 assert.equal(remaining[0].querySelector('[data-slot=toast-title]').textContent,'Second');
}));

test('the action runs its handler and closes the toast', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 const ran = [];
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{title:'Deleted',duration:0,action:{label:'Undo',onClick:()=>ran.push('undo')}});
 const action = document.querySelector('[data-slot=toast-action]');
 assert.equal(action.textContent,'Undo');
 await click(dom,action);
 assert.deepEqual(ran,['undo']);
 assert.equal(toastEls(document).length,0);
}));

test('a toast closes itself after its duration', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{title:'Briefly',duration:40});
 assert.equal(toastEls(document).length,1);
 await wait(120);
 assert.equal(toastEls(document).length,0);
}));

test('a zero duration keeps the toast until it is closed', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{title:'Stays',duration:0});
 await wait(80);
 assert.equal(toastEls(document).length,1);
}));

test('hovering pauses the timer, and leaving resumes it with the time that was left', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const manager = createToastManager();
 await renderToaster(document,{toastManager:manager});
 await addToast(manager,{title:'Hover me',duration:150});
 const item = toastEls(document)[0];
 await pointerOver(dom,item);
 await wait(250);
 assert.equal(toastEls(document).length,1,'the timer is paused while hovered');
 await pointerOut(dom,item);
 await wait(250);
 assert.equal(toastEls(document).length,0,'the timer resumes after the pointer leaves');
}));

test('separate managers keep their own toasts', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const first = createToastManager();
 const second = createToastManager();
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement('div',null,
  createElement(Toaster,{toastManager:first}),
  createElement(Toaster,{toastManager:second})));});
 await addToast(first,{title:'Only in first',duration:0});
 const regions = Array.from(document.querySelectorAll('[data-slot=toast-viewport]'));
 assert.equal(regions[0].querySelectorAll('[data-slot=toast]').length,1);
 assert.equal(regions[1].querySelectorAll('[data-slot=toast]').length,0);
}));

test('the default manager is exported for use without a provider', ()=>{
 assert.equal(typeof toast.add,'function');
 assert.equal(typeof toast.close,'function');
});

test('ToastTitle needs a Toast ancestor', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const originalError = console.error;
 console.error = () => {};
 try{
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(ToastTitle,null,'Orphan'));}),
   /inside Toast/
  );
 } finally {
  console.error = originalError;
 }
}));

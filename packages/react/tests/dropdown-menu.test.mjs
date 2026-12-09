import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {
 DropdownMenu,DropdownMenuCheckboxItem,DropdownMenuContent,DropdownMenuGroup,DropdownMenuItem,DropdownMenuLabel,
 DropdownMenuRadioGroup,DropdownMenuRadioItem,DropdownMenuSeparator,DropdownMenuShortcut,DropdownMenuSub,
 DropdownMenuSubContent,DropdownMenuSubTrigger,DropdownMenuTrigger
} from '../.test-dist/index.mjs';

function withDom(run){
 const dom = new JSDOM('<!doctype html><div id="root"></div><button id="outside">Outside</button>',{url:'https://example.test'});
 // React loads a legacy input-event polyfill (for old IE) because JSDOM is not a DOM it recognises at import time. The
 // polyfill calls attachEvent/detachEvent on a focused input; these no-ops let it run without changing what the tests check.
 for(const method of ['attachEvent','detachEvent']) if(!(method in dom.window.HTMLElement.prototype)) Object.defineProperty(dom.window.HTMLElement.prototype,method,{value:()=>{},configurable:true,writable:true});
 const saved = new Map();
 const globals = {window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true};
 for(const [name,value] of Object.entries(globals)){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});}
 return Promise.resolve().then(()=>run(dom)).finally(()=>{for(const [name,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}dom.window.close();});
}

const press = (dom,target,key,init={})=>act(async()=>{target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...init}));});
const click = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true,cancelable:true}));});
const pointerDown = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.Event('pointerdown',{bubbles:true,cancelable:true}));});
const focusOut = (dom,target,relatedTarget)=>act(async()=>{target.dispatchEvent(new dom.window.FocusEvent('focusout',{bubbles:true,relatedTarget}));});

function renderMenu(document,rootProps={},itemsProps={}){
 const root = createRoot(document.getElementById('root'));
 const onSelect = itemsProps.onSelect ?? (()=>{});
 return act(async()=>{root.render(createElement(DropdownMenu,rootProps,
  createElement(DropdownMenuTrigger,{id:'menu-trigger'},'Actions'),
  createElement(DropdownMenuContent,null,
   createElement(DropdownMenuLabel,null,'My account'),
   createElement(DropdownMenuSeparator),
   createElement(DropdownMenuGroup,null,
    createElement(DropdownMenuItem,{id:'item-edit',onClick:onSelect},'Edit',createElement(DropdownMenuShortcut,null,'⌘E')),
    createElement(DropdownMenuItem,{id:'item-disabled',disabled:true},'Disabled'),
    createElement(DropdownMenuItem,{id:'item-delete',variant:'destructive'},'Delete')),
   createElement(DropdownMenuSeparator),
   createElement(DropdownMenuItem,{id:'item-last'},'Last'))));
 }).then(()=>root);
}

const contentEl = document => document.querySelector('[data-slot=dropdown-menu-content]');
const isOpen = document => !contentEl(document).hidden;
const activeId = document => document.activeElement?.id ?? '';

test('menu is closed by default and the trigger reports it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 const trigger = document.getElementById('menu-trigger');
 assert.equal(isOpen(document),false);
 assert.equal(trigger.getAttribute('aria-haspopup'),'menu');
 assert.equal(trigger.getAttribute('aria-expanded'),'false');
 assert.equal(trigger.getAttribute('aria-controls'),null);
 assert.equal(contentEl(document).getAttribute('role'),'menu');
}));

test('clicking the trigger opens the menu, links it, and focuses the first enabled item', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 const trigger = document.getElementById('menu-trigger');
 await click(dom,trigger);
 assert.equal(isOpen(document),true);
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(trigger.getAttribute('aria-controls'),contentEl(document).id);
 assert.equal(activeId(document),'item-edit');
}));

test('ArrowDown and ArrowUp move between enabled items, wrap, and Home and End jump', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 await click(dom,document.getElementById('menu-trigger'));
 await press(dom,document.activeElement,'ArrowDown');
 assert.equal(activeId(document),'item-delete','the disabled item is skipped');
 await press(dom,document.activeElement,'ArrowDown');
 assert.equal(activeId(document),'item-last');
 await press(dom,document.activeElement,'ArrowDown');
 assert.equal(activeId(document),'item-edit','ArrowDown wraps to the first item');
 await press(dom,document.activeElement,'ArrowUp');
 assert.equal(activeId(document),'item-last','ArrowUp wraps to the last item');
 await press(dom,document.activeElement,'Home');
 assert.equal(activeId(document),'item-edit');
 await press(dom,document.activeElement,'End');
 assert.equal(activeId(document),'item-last');
}));

test('the trigger opens the menu with ArrowDown', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 const trigger = document.getElementById('menu-trigger');
 trigger.focus();
 await press(dom,trigger,'ArrowDown');
 assert.equal(isOpen(document),true);
}));

test('Escape closes the menu and returns focus to the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 await click(dom,document.getElementById('menu-trigger'));
 await press(dom,document.activeElement,'Escape');
 assert.equal(isOpen(document),false);
 assert.ok(document.activeElement===document.getElementById('menu-trigger'),'focus returns to the trigger');
}));

test('Tab closes the menu and returns focus to the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 await click(dom,document.getElementById('menu-trigger'));
 await press(dom,document.activeElement,'Tab');
 assert.equal(isOpen(document),false);
 assert.ok(document.activeElement===document.getElementById('menu-trigger'));
}));

test('choosing an item runs its handler, closes the menu and returns focus to the trigger', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const selected = [];
 await renderMenu(document,{},{onSelect:()=>selected.push('edit')});
 await click(dom,document.getElementById('menu-trigger'));
 await click(dom,document.getElementById('item-edit'));
 assert.deepEqual(selected,['edit']);
 assert.equal(isOpen(document),false);
 assert.ok(document.activeElement===document.getElementById('menu-trigger'));
}));

test('a disabled item does nothing and keeps the menu open', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document);
 await click(dom,document.getElementById('menu-trigger'));
 await click(dom,document.getElementById('item-disabled'));
 assert.equal(isOpen(document),true);
 assert.equal(document.getElementById('item-disabled').getAttribute('aria-disabled'),'true');
}));

test('Enter on an item chooses it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const selected = [];
 await renderMenu(document,{},{onSelect:()=>selected.push('edit')});
 await click(dom,document.getElementById('menu-trigger'));
 await press(dom,document.activeElement,'Enter');
 assert.deepEqual(selected,['edit']);
 assert.equal(isOpen(document),false);
}));

test('a pointer press outside closes the menu', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document,{defaultOpen:true});
 await pointerDown(dom,document.getElementById('outside'));
 assert.equal(isOpen(document),false);
}));

test('focus leaving the menu closes it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderMenu(document,{defaultOpen:true});
 await focusOut(dom,document.getElementById('item-edit'),document.getElementById('outside'));
 assert.equal(isOpen(document),false);
}));

test('checkbox items toggle through click and Enter, and stay open', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(DropdownMenu,{defaultOpen:true},
  createElement(DropdownMenuTrigger,{id:'menu-trigger'},'View'),
  createElement(DropdownMenuContent,null,
   createElement(DropdownMenuCheckboxItem,{id:'show-status',checked:false,onCheckedChange:v=>changes.push(v)},'Status'))));});
 const item = document.getElementById('show-status');
 assert.equal(item.getAttribute('role'),'menuitemcheckbox');
 assert.equal(item.getAttribute('aria-checked'),'false');
 await click(dom,item);
 assert.deepEqual(changes,[true]);
 assert.equal(isOpen(document),true,'the menu stays open');
 await press(dom,item,'Enter');
 assert.deepEqual(changes,[true,true],'Enter toggles the controlled item again');
}));

test('radio items choose a value within their group and stay open', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const values = [];
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(DropdownMenu,{defaultOpen:true},
  createElement(DropdownMenuTrigger,{id:'menu-trigger'},'Sort'),
  createElement(DropdownMenuContent,null,
   createElement(DropdownMenuRadioGroup,{defaultValue:'name',onValueChange:v=>values.push(v)},
    createElement(DropdownMenuRadioItem,{id:'sort-name',value:'name'},'Name'),
    createElement(DropdownMenuRadioItem,{id:'sort-date',value:'date'},'Date')))));});
 assert.equal(document.getElementById('sort-name').getAttribute('aria-checked'),'true');
 assert.equal(document.getElementById('sort-date').getAttribute('aria-checked'),'false');
 await click(dom,document.getElementById('sort-date'));
 assert.deepEqual(values,['date']);
 assert.equal(document.getElementById('sort-date').getAttribute('aria-checked'),'true');
 assert.equal(isOpen(document),true);
}));

test('a submenu opens from its trigger with ArrowRight, and Escape closes only the submenu', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(DropdownMenu,{defaultOpen:true},
  createElement(DropdownMenuTrigger,{id:'menu-trigger'},'More'),
  createElement(DropdownMenuContent,null,
   createElement(DropdownMenuSub,null,
    createElement(DropdownMenuSubTrigger,{id:'share'},'Share'),
    createElement(DropdownMenuSubContent,null,
     createElement(DropdownMenuItem,{id:'share-mail'},'Email'),
     createElement(DropdownMenuItem,{id:'share-link'},'Copy link'))),
   createElement(DropdownMenuItem,{id:'item-other'},'Other'))));});
 const trigger = document.getElementById('share');
 trigger.focus();
 await press(dom,trigger,'ArrowRight');
 const sub = document.querySelector('[data-slot=dropdown-menu-sub-content]');
 assert.equal(sub.hidden,false);
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(activeId(document),'share-mail','focus moves into the submenu');
 await press(dom,document.activeElement,'Escape');
 assert.equal(sub.hidden,true,'Escape closes the submenu');
 assert.equal(isOpen(document),true,'the parent menu stays open');
 assert.ok(document.activeElement===trigger,'focus returns to the submenu trigger');
}));

test('ArrowLeft in a submenu closes it', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(DropdownMenu,{defaultOpen:true},
  createElement(DropdownMenuTrigger,{id:'menu-trigger'},'More'),
  createElement(DropdownMenuContent,null,
   createElement(DropdownMenuSub,{defaultOpen:true},
    createElement(DropdownMenuSubTrigger,{id:'share'},'Share'),
    createElement(DropdownMenuSubContent,null,createElement(DropdownMenuItem,{id:'share-mail'},'Email')))))); });
 const sub = document.querySelector('[data-slot=dropdown-menu-sub-content]');
 assert.equal(sub.hidden,false);
 await press(dom,document.getElementById('share-mail'),'ArrowLeft');
 assert.equal(sub.hidden,true);
 assert.ok(document.activeElement===document.getElementById('share'));
}));

test('parts need a DropdownMenu ancestor', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const originalError = console.error;
 console.error = () => {};
 try{
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(DropdownMenuItem,null,'Orphan'));}),
   /inside DropdownMenu/
  );
 } finally {
  console.error = originalError;
 }
}));

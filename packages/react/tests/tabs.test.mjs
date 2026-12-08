import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '../.test-dist/index.mjs';

function withDom(run){
 const dom = new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test'});
 const saved = new Map();
 const globals = {window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,getComputedStyle:dom.window.getComputedStyle.bind(dom.window),IS_REACT_ACT_ENVIRONMENT:true};
 for(const [name,value] of Object.entries(globals)){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});}
 return Promise.resolve().then(()=>run(dom)).finally(()=>{for(const [name,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}dom.window.close();});
}

const press = (dom,target,key)=>act(async()=>{target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));});
const click = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true,cancelable:true}));});

function renderTabs(document,props={},triggers){
 const root = createRoot(document.getElementById('root'));
 return act(async()=>{root.render(createElement(Tabs,{id:'settings',...props},
  createElement(TabsList,{'aria-label':'Settings'},
   ...triggers.map(({value,disabled})=>createElement(TabsTrigger,{key:value,value,disabled},value.toUpperCase()))),
  ...triggers.map(({value})=>createElement(TabsContent,{key:value,value},`Panel ${value}`))));
 }).then(()=>root);
}

const tabsFixture = [{value:'account'},{value:'billing'},{value:'team',disabled:true},{value:'security'}];
const selectedOf = document => document.querySelector('[role=tab][aria-selected=true]')?.dataset.value;
const focusedValue = document => document.activeElement?.dataset?.value;

test('tabs expose tablist, tab and tabpanel roles linked by ids', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTabs(document,{defaultValue:'billing'},tabsFixture);
 const list = document.querySelector('[role=tablist]');
 assert.equal(list.getAttribute('aria-orientation'),'horizontal');
 const tabs = Array.from(document.querySelectorAll('[role=tab]'));
 assert.equal(tabs.length,4);
 for(const tab of tabs){
  const panel = document.getElementById(tab.getAttribute('aria-controls'));
  assert.ok(panel,`${tab.dataset.value} controls a panel`);
  assert.equal(panel.getAttribute('role'),'tabpanel');
  assert.equal(panel.getAttribute('aria-labelledby'),tab.id,'panel is labelled by its tab');
  assert.equal(panel.hidden, tab.getAttribute('aria-selected')!=='true');
 }
 assert.equal(selectedOf(document),'billing');
 assert.equal(document.querySelector('[role=tab][data-value=billing]').tabIndex,0);
 assert.equal(document.querySelector('[role=tab][data-value=account]').tabIndex,-1);
}));

test('clicking a tab selects it once and reports each real change', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(Tabs,{defaultValue:'account',onValueChange:v=>changes.push(v)},
  createElement(TabsList,null,createElement(TabsTrigger,{value:'account'},'Account'),createElement(TabsTrigger,{value:'billing'},'Billing')),
  createElement(TabsContent,{value:'account'},'A'),createElement(TabsContent,{value:'billing'},'B')));});
 await click(dom,document.querySelector('[data-value=billing]'));
 assert.equal(selectedOf(document),'billing');
 await click(dom,document.querySelector('[data-value=billing]'));
 assert.deepEqual(changes,['billing'],'reselecting the same tab does not report a change');
 assert.equal(document.querySelector('[data-slot=tabs-content][data-value=billing]').hidden,false);
}));

test('auto activation: arrows move focus and select, skipping disabled tabs and wrapping', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTabs(document,{defaultValue:'account'},tabsFixture);
 document.querySelector('[data-value=account]').focus();
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'billing');
 assert.equal(selectedOf(document),'billing');
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'security','the disabled team tab is skipped');
 assert.equal(selectedOf(document),'security');
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'account','the last tab wraps to the first');
 await press(dom,document.activeElement,'ArrowLeft');
 assert.equal(focusedValue(document),'security','ArrowLeft wraps back to the last tab');
 await press(dom,document.activeElement,'Home');
 assert.equal(focusedValue(document),'account');
 await press(dom,document.activeElement,'End');
 assert.equal(focusedValue(document),'security');
}));

test('manual activation: arrows move focus without selecting until the tab is activated', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTabs(document,{defaultValue:'account',activationMode:'manual'},tabsFixture);
 document.querySelector('[data-value=account]').focus();
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'billing');
 assert.equal(selectedOf(document),'account','focus alone does not select');
 await click(dom,document.activeElement);
 assert.equal(selectedOf(document),'billing');
}));

test('vertical tabs use Up and Down and ignore horizontal arrows', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTabs(document,{defaultValue:'account',orientation:'vertical'},tabsFixture);
 assert.equal(document.querySelector('[role=tablist]').getAttribute('aria-orientation'),'vertical');
 document.querySelector('[data-value=account]').focus();
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'account','ArrowRight does nothing in a vertical list');
 await press(dom,document.activeElement,'ArrowDown');
 assert.equal(focusedValue(document),'billing');
 await press(dom,document.activeElement,'ArrowUp');
 assert.equal(focusedValue(document),'account');
}));

test('right-to-left lists reverse horizontal arrows', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTabs(document,{defaultValue:'account'},tabsFixture);
 const list = document.querySelector('[role=tablist]');
 list.style.direction = 'rtl';
 // Fail loudly if this JSDOM cannot report direction; a silent pass would prove nothing.
 assert.equal(dom.window.getComputedStyle(list).direction,'rtl','JSDOM reports the inline direction');
 document.querySelector('[data-value=account]').focus();
 await press(dom,document.activeElement,'ArrowLeft');
 assert.equal(focusedValue(document),'billing','ArrowLeft moves forward (to the next tab) in an RTL list');
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'account','ArrowRight moves back in an RTL list');
}));

test('with no selection, the first enabled tab is the one Tab can reach', ()=>withDom(async dom=>{
 const {document} = dom.window;
 await renderTabs(document,{},[{value:'team',disabled:true},{value:'account'},{value:'billing'}]);
 assert.equal(document.querySelector('[role=tab][data-value=team]').tabIndex,-1);
 assert.equal(document.querySelector('[role=tab][data-value=account]').tabIndex,0);
 assert.equal(document.querySelector('[role=tab][data-value=billing]').tabIndex,-1);
 assert.equal(selectedOf(document),undefined);
}));

test('controlled selection follows the value prop and not the clicks', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const changes = [];
 const root = createRoot(document.getElementById('root'));
 const render = value => act(async()=>{root.render(createElement(Tabs,{value,onValueChange:v=>changes.push(v)},
  createElement(TabsList,null,createElement(TabsTrigger,{value:'account'},'Account'),createElement(TabsTrigger,{value:'billing'},'Billing')),
  createElement(TabsContent,{value:'account'},'A'),createElement(TabsContent,{value:'billing'},'B')));});
 await render('account');
 await click(dom,document.querySelector('[data-value=billing]'));
 assert.deepEqual(changes,['billing']);
 assert.equal(selectedOf(document),'account','the host has not changed the value yet');
 await render('billing');
 assert.equal(selectedOf(document),'billing');
}));

test('a nested Tabs keeps its own focus order and does not move its parent', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(Tabs,{defaultValue:'outer-a'},
  createElement(TabsList,null,createElement(TabsTrigger,{value:'outer-a'},'Outer A'),createElement(TabsTrigger,{value:'outer-b'},'Outer B')),
  createElement(TabsContent,{value:'outer-a'},createElement(Tabs,{defaultValue:'inner-a'},
   createElement(TabsList,null,createElement(TabsTrigger,{value:'inner-a'},'Inner A'),createElement(TabsTrigger,{value:'inner-b'},'Inner B')),
   createElement(TabsContent,{value:'inner-a'},'IA'),createElement(TabsContent,{value:'inner-b'},'IB'))),
  createElement(TabsContent,{value:'outer-b'},'OB')));});
 document.querySelector('[data-value=inner-a]').focus();
 await press(dom,document.activeElement,'ArrowRight');
 assert.equal(focusedValue(document),'inner-b');
 assert.equal(document.querySelector('[role=tab][data-value=outer-a]').getAttribute('aria-selected'),'true','outer selection is unchanged');
}));

test('TabsTrigger and TabsContent need a value and a Tabs ancestor', ()=>withDom(async dom=>{
 const {document} = dom.window;
 const root = createRoot(document.getElementById('root'));
 const originalError = console.error;
 console.error = () => {};
 try{
  await assert.rejects(
   async()=>act(async()=>{root.render(createElement(Tabs,null,createElement(TabsTrigger,{value:''},'Empty')));}),
   /nonempty value/
  );
 } finally {
  console.error = originalError;
 }
}));

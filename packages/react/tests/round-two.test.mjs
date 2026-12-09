import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement,useState} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {
 Accordion,AccordionItem,AccordionTrigger,AccordionContent,
 Breadcrumb,BreadcrumbList,BreadcrumbItem,BreadcrumbLink,BreadcrumbPage,BreadcrumbSeparator,BreadcrumbEllipsis,
 Pagination,PaginationContent,PaginationItem,PaginationLink,PaginationPrevious,PaginationNext,PaginationEllipsis,
 Table,TableHeader,TableBody,TableFooter,TableRow,TableHead,TableCell,TableCaption,
 Sheet,SheetTrigger,SheetContent,SheetHeader,SheetFooter,SheetTitle,SheetDescription,SheetClose,
 Combobox,ComboboxInput,ComboboxClear,ComboboxTrigger,ComboboxValue,ComboboxCollection,ComboboxChips,ComboboxChip,ComboboxChipsInput,ComboboxContent,ComboboxList,ComboboxItem,ComboboxEmpty,
 NumberField,validateNumberField,
} from '../.test-dist/index.mjs';

// react-dom reads the DOM globals when it loads, so the test loads it after they are in place. Without them React
// falls back to its IE input-event path, which jsdom does not provide.
const bootstrap = new JSDOM('<!doctype html><div id="root"></div><div id="second"></div>',{url:'https://example.test'});
Object.assign(globalThis,{window:bootstrap.window,document:bootstrap.window.document,HTMLElement:bootstrap.window.HTMLElement,Node:bootstrap.window.Node,IS_REACT_ACT_ENVIRONMENT:true});
const {createRoot} = await import('react-dom/client');

function withDom(run){
 const dom = new JSDOM('<!doctype html><div id="root"></div><div id="second"></div>',{url:'https://example.test'});
 const saved = new Map();
 const globals = {window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true};
 for(const [name,value] of Object.entries(globals)){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});}
 return Promise.resolve().then(()=>run(dom)).finally(()=>{for(const [name,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}dom.window.close();});
}
const key = (dom,target,k,init={})=>act(async()=>{target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...init}));});
const click = (dom,target)=>act(async()=>{target.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true,cancelable:true}));});
// React reads the value from the native setter, so the test sets it there and then dispatches input.
const type = (dom,input,text)=>act(async()=>{
 Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,text);
 input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
});
// DOM nodes are compared as booleans so a failing assertion never formats a node.
const isActive = (document,element) => document.activeElement===element;

test('server markup for breadcrumb, pagination and table keeps navigation and table semantics',()=>{
 const crumbs = renderToStaticMarkup(createElement(Breadcrumb,null,createElement(BreadcrumbList,null,
  createElement(BreadcrumbItem,null,createElement(BreadcrumbLink,{href:'/'},'Home')),
  createElement(BreadcrumbSeparator),
  createElement(BreadcrumbItem,null,createElement(BreadcrumbEllipsis)),
  createElement(BreadcrumbSeparator),
  createElement(BreadcrumbItem,null,createElement(BreadcrumbPage,null,'Chairs')))));
 assert.match(crumbs,/<nav[^>]+aria-label="Breadcrumb"[^>]+data-slot="breadcrumb"/);
 assert.match(crumbs,/<a[^>]+href="\/"[^>]+data-slot="breadcrumb-link"/);
 assert.match(crumbs,/aria-current="page"[^>]*>Chairs<\/span>/);
 assert.equal((crumbs.match(/role="presentation" aria-hidden="true"/g)||[]).length,3,'separators and ellipsis are decorative');

 const pages = renderToStaticMarkup(createElement(Pagination,null,createElement(PaginationContent,null,
  createElement(PaginationItem,null,createElement(PaginationPrevious)),
  createElement(PaginationItem,null,createElement(PaginationLink,{href:'?page=1',isActive:true},'1')),
  createElement(PaginationItem,null,createElement(PaginationEllipsis)),
  createElement(PaginationItem,null,createElement(PaginationNext,{href:'?page=3'})))));
 assert.match(pages,/<nav[^>]+aria-label="Pagination"/);
 assert.match(pages,/<span[^>]+data-slot="pagination-link"[^>]+aria-disabled="true"[^>]*>[\s\S]*?Previous/,'first page previous is disabled');
 assert.match(pages,/<a[^>]+data-active=""[^>]+aria-current="page"[^>]*>1<\/a>/);
 assert.match(pages,/<a[^>]+href="\?page=3"[^>]+aria-label="Go to next page"/);
 assert.match(pages,/class="[^"]*size-8/,'page links default to the icon size, as shadcn does');

 const grid = renderToStaticMarkup(createElement(Table,{caption:'Orders',density:'compact',striped:true},
  createElement(TableHeader,null,createElement(TableRow,null,createElement(TableHead,null,'Order'),createElement(TableHead,null,'Total'))),
  createElement(TableBody,null,createElement(TableRow,null,createElement(TableCell,null,'A-100'),createElement(TableCell,null,'$40'))),
  createElement(TableFooter,null,createElement(TableRow,null,createElement(TableCell,null,'Sum'),createElement(TableCell,null,'$40')))));
 assert.match(grid,/<div[^>]+role="region"[^>]+aria-label="Orders: scrollable table"[^>]+tabindex="0"/);
 assert.match(grid,/<caption>Orders<\/caption>/);
 assert.match(grid,/data-density="compact"[^>]+data-striped="true"/);
 assert.equal((grid.match(/<th[^>]+scope="col"/g)||[]).length,2);
 assert.match(grid,/<tfoot[^>]*data-slot="table-footer"/);
});

test('server markup for accordion and sheet keeps closed panels hidden and linked to their triggers',()=>{
 const accordion = renderToStaticMarkup(createElement(Accordion,{defaultValue:['a']},
  createElement(AccordionItem,{value:'a'},createElement(AccordionTrigger,null,'Shipping'),createElement(AccordionContent,null,'Ships in two days')),
  createElement(AccordionItem,{value:'b'},createElement(AccordionTrigger,null,'Returns'),createElement(AccordionContent,null,'Thirty days'))));
 assert.equal((accordion.match(/aria-expanded="true"/g)||[]).length,1);
 assert.equal((accordion.match(/aria-expanded="false"/g)||[]).length,1);
 const controls = accordion.match(/aria-controls="([^"]+)"/g).map(match=>match.slice(15,-1));
 for(const id of controls) assert.match(accordion,new RegExp(`<div[^>]+id="${id}"[^>]+role="region"`));
 assert.match(accordion,/<div[^>]+role="region"[^>]+hidden=""/);

 const sheet = renderToStaticMarkup(createElement(Sheet,null,
  createElement(SheetTrigger,null,'Filters'),
  createElement(SheetContent,null,createElement(SheetHeader,null,createElement(SheetTitle,null,'Filter results'),createElement(SheetDescription,null,'Narrow the list'))),
 ));
 assert.match(sheet,/<button[^>]+aria-haspopup="dialog"[^>]+aria-expanded="false"/);
 assert.match(sheet,/<div[^>]+role="dialog"[^>]+aria-modal="true"[^>]+hidden=""[^>]+data-side="inline-end"/);
 assert.match(sheet,/<h2[^>]+data-slot="sheet-title"/);
});

test('NumberField validates its configuration and renders bounded step controls',()=>{
 assert.throws(()=>validateNumberField({min:5,max:1,step:1}),/must not exceed max/);
 assert.throws(()=>validateNumberField({min:0,max:10,step:2,value:3}),/step grid/);
 assert.throws(()=>validateNumberField({min:0,step:0}),/positive numeric step/);
 const html = renderToStaticMarkup(createElement(NumberField,{id:'qty',label:'Quantity',defaultValue:2,min:0,max:4}));
 assert.match(html,/<label[^>]+for="qty"[^>]*>Quantity<\/label>/);
 assert.match(html,/<input[^>]+id="qty"[^>]+type="number"[^>]+min="0"[^>]+max="4"[^>]+value="2"/);
 assert.match(html,/aria-label="Decrease Quantity"/);
 assert.match(html,/aria-label="Increase Quantity"/);
});

test('accordion opens one panel at a time, skips disabled items and moves focus with arrow keys',()=>withDom(async dom=>{
 const document = dom.window.document;
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(Accordion,{defaultValue:['a']},
  createElement(AccordionItem,{value:'a'},createElement(AccordionTrigger,null,'Alpha'),createElement(AccordionContent,{},'Panel A')),
  createElement(AccordionItem,{value:'b'},createElement(AccordionTrigger,null,'Bravo'),createElement(AccordionContent,{},'Panel B')),
  createElement(AccordionItem,{value:'c',disabled:true},createElement(AccordionTrigger,null,'Charlie'),createElement(AccordionContent,{},'Panel C'))));});
 const trigger = value => document.querySelector(`[data-value="${value}"] > [data-slot=accordion-trigger]`);
 const expanded = value => trigger(value).getAttribute('aria-expanded');
 assert.equal(expanded('a'),'true');
 assert.equal(expanded('b'),'false');
 await click(dom,trigger('b'));
 assert.equal(expanded('a'),'false','opening one item closes the other');
 assert.equal(expanded('b'),'true');
 await click(dom,trigger('b'));
 assert.equal(expanded('b'),'false','an open item closes again');
 assert.equal(trigger('c').disabled,true);
 await click(dom,trigger('c'));
 assert.equal(expanded('c'),'false','a disabled item does not open');

 trigger('a').focus();
 await key(dom,trigger('a'),'ArrowDown');
 assert.equal(isActive(document,trigger('b')),true,'ArrowDown skips the disabled item');
 await key(dom,trigger('b'),'ArrowDown');
 assert.equal(isActive(document,trigger('a')),true,'ArrowDown wraps to the first item');
 await key(dom,trigger('a'),'End');
 assert.equal(isActive(document,trigger('b')),true,'End goes to the last enabled item');
 await key(dom,trigger('b'),'Home');
 assert.equal(isActive(document,trigger('a')),true,'Home goes to the first item');
 await act(async()=>root.unmount());
}));

test('multiple accordion items stay open together',()=>withDom(async dom=>{
 const document = dom.window.document;
 const trigger = value => document.querySelector(`[data-value="${value}"] > [data-slot=accordion-trigger]`);
  const root = createRoot(document.getElementById('second'));
 await act(async()=>{root.render(createElement(Accordion,{multiple:true},
  createElement(AccordionItem,{value:'a'},createElement(AccordionTrigger,null,'One'),createElement(AccordionContent,{},'First')),
  createElement(AccordionItem,{value:'b'},createElement(AccordionTrigger,null,'Two'),createElement(AccordionContent,{},'Second'))));});
 await click(dom,trigger('a'));
 await click(dom,trigger('b'));
 assert.equal(trigger('a').getAttribute('aria-expanded'),'true');
 assert.equal(trigger('b').getAttribute('aria-expanded'),'true');
 await act(async()=>root.unmount());
}));

test('NumberField steps within bounds, reports changes and disables controls at the limits',()=>withDom(async dom=>{
 const document = dom.window.document;
 const changes = [];
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement('form',{id:'qty-form'},createElement(NumberField,{id:'qty',label:'Quantity',defaultValue:2,min:0,max:4,onValueChange:value=>changes.push(value)})));});
 const input = document.getElementById('qty');
 const button = label => document.querySelector(`button[aria-label="${label}"]`);
 assert.equal(input.value,'2');
 await click(dom,button('Increase Quantity'));
 assert.equal(input.value,'3');
 await click(dom,button('Increase Quantity'));
 await click(dom,button('Increase Quantity'));
 assert.equal(input.value,'4');
 assert.equal(button('Increase Quantity').disabled,true,'increase is disabled at max');
 await click(dom,button('Decrease Quantity'));
 assert.equal(button('Increase Quantity').disabled,false);
 await type(dom,input,'0');
 assert.equal(button('Decrease Quantity').disabled,true,'decrease is disabled at min');
 await type(dom,input,'1.5');
 assert.equal(input.value,'1.5');
 await click(dom,button('Increase Quantity'));
 assert.equal(input.value,'2','stepping up from an off-grid value lands on the next grid value');
 assert.deepEqual(changes,[3,4,3,0,1.5,2]);
 await act(async()=>{root.unmount();});
}));

test('NumberField restores its value when the form resets',()=>withDom(async dom=>{
 const document = dom.window.document;
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement('form',{id:'reset-form'},createElement(NumberField,{id:'reset-qty',label:'Quantity',defaultValue:2,min:0,max:9})));});
 const input = document.getElementById('reset-qty');
 await click(dom,document.querySelector('button[aria-label="Increase Quantity"]'));
 assert.equal(input.value,'3');
 await act(async()=>{document.getElementById('reset-form').dispatchEvent(new dom.window.Event('reset',{bubbles:true}));});
 await act(async()=>{await new Promise(done=>setTimeout(done,5));});
 assert.equal(input.value,'2');
 await act(async()=>{root.unmount();});
}));

test('Combobox filters options as the user types, selects with the keyboard and closes on Escape',()=>withDom(async dom=>{
 const document = dom.window.document;
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(Combobox,{name:'fruit',defaultValue:'pear'},
  createElement(ComboboxInput,{id:'fruit-input','aria-label':'Fruit'}),
  createElement(ComboboxContent,null,
   createElement(ComboboxEmpty,null,'No fruit'),
   createElement(ComboboxList,null,
    createElement(ComboboxItem,{value:'apple'},'Apple'),
    createElement(ComboboxItem,{value:'pear'},'Pear'),
    createElement(ComboboxItem,{value:'plum',disabled:true},'Plum'),
    createElement(ComboboxItem,{value:'banana'},'Banana')))));});
 const input = document.getElementById('fruit-input');
 const option = value => document.querySelector(`[role=option][data-value="${value}"]`);
 const hiddenValue = () => document.querySelector('input[name=fruit]').value;
 const empty = () => document.querySelector('[data-slot=combobox-empty]');
 const content = () => document.querySelector('[data-slot=combobox-content]');
 assert.equal(input.value,'Pear',"the selected option's text is shown");
 assert.equal(hiddenValue(),'pear');
 assert.equal(input.getAttribute('aria-expanded'),'false');
 assert.equal(content().hidden,true);

 await click(dom,input);
 assert.equal(input.getAttribute('aria-expanded'),'true');
 assert.equal(content().hidden,false,'clicking the input opens the list');
 assert.equal(option('apple').hidden,false);

 await type(dom,input,'an');
 assert.equal(option('apple').hidden,true,'Apple is filtered out');
 assert.equal(option('banana').hidden,false,'Banana matches');
 assert.equal(empty().hidden,true,'no empty message while something matches');

 await type(dom,input,'zz');
 assert.equal(empty().hidden,false,'the empty message shows when nothing matches');
 assert.equal(empty().textContent,'No fruit');

 await type(dom,input,'a');
 await key(dom,input,'ArrowDown');
 assert.equal(input.getAttribute('aria-activedescendant'),option('apple').id,'the first match is highlighted');
 await key(dom,input,'ArrowDown');
 assert.equal(input.getAttribute('aria-activedescendant'),option('pear').id);
 await key(dom,input,'Enter');
 assert.equal(input.value,'Pear','choosing shows the option text');
 assert.equal(hiddenValue(),'pear');
 assert.equal(content().hidden,true,'choosing closes the list');

 await key(dom,input,'ArrowDown');
 assert.equal(content().hidden,false,'ArrowDown opens a closed list');
 await key(dom,input,'Escape');
 assert.equal(content().hidden,true,'Escape closes the list');
 assert.equal(input.value,'Pear','Escape keeps the selected text');

 await click(dom,input);
 await click(dom,option('plum'));
 assert.equal(hiddenValue(),'pear','a disabled option cannot be chosen');

 await act(async()=>{input.dispatchEvent(new dom.window.FocusEvent('focusout',{bubbles:true,relatedTarget:null}));});
 assert.equal(content().hidden,true,'leaving the combobox closes the list');
 await act(async()=>root.unmount());
}));

test('Sheet moves focus into the panel, traps Tab, and returns focus on close',()=>withDom(async dom=>{
 const document = dom.window.document;
 const changes = [];
 const root = createRoot(document.getElementById('root'));
 await act(async()=>{root.render(createElement(Sheet,{onOpenChange:open=>changes.push(open)},
  createElement(SheetTrigger,{id:'open-sheet'},'Filters'),
  createElement(SheetContent,{'aria-label':'Filters panel'},
   createElement(SheetHeader,null,createElement(SheetTitle,null,'Filter results'),createElement(SheetDescription,null,'Narrow the list')),
   createElement('input',{id:'first-filter'}),
   createElement(SheetFooter,null,createElement('button',{id:'apply'},'Apply')))));});
 const trigger = document.getElementById('open-sheet');
 const panel = () => document.querySelector('[data-slot=sheet-content]');
 const overlay = () => document.querySelector('[data-slot=sheet-overlay]');
 assert.equal(panel().hidden,true);
 assert.equal(trigger.getAttribute('aria-expanded'),'false');

 await click(dom,trigger);
 assert.equal(panel().hidden,false);
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(isActive(document,document.getElementById('first-filter')),true,'focus moves to the first control in the panel');

 const close = document.querySelector('button[aria-label="Close panel"]');
 close.focus();
 await key(dom,close,'Tab');
 assert.equal(isActive(document,document.getElementById('first-filter')),true,'Tab from the last control wraps to the first');
 await key(dom,document.getElementById('first-filter'),'Tab',{shiftKey:true});
 assert.equal(isActive(document,close),true,'Shift+Tab from the first control wraps to the last');

 await key(dom,document.getElementById('first-filter'),'Escape');
 assert.equal(panel().hidden,true,'Escape closes the panel');
 assert.equal(isActive(document,trigger),true,'focus returns to the trigger');

 await click(dom,trigger);
 await click(dom,overlay());
 assert.equal(panel().hidden,true,'the overlay closes the panel');

 await click(dom,trigger);
 await click(dom,document.querySelector('button[aria-label="Close panel"]'));
 assert.equal(panel().hidden,true,'the close button closes the panel');
 assert.deepEqual(changes,[true,false,true,false,true,false]);
 await act(async()=>root.unmount());
}));

test('Sheet parts must be rendered inside Sheet',()=>{
 assert.throws(()=>renderToStaticMarkup(createElement(SheetTrigger,null,'Open')),/inside Sheet/);
 assert.equal(typeof SheetClose,'function');
});

test('Combobox trigger toggles the list from the chevron, keeps focus on the input and shows the value',()=>withDom(async dom=>{
 const document = dom.window.document;
 const root = createRoot(document.getElementById('root'));
 const choices = createElement(Combobox,{defaultValue:'pear'},
  createElement('div',{},
   createElement(ComboboxInput,{id:'pick-input','aria-label':'Fruit',showTrigger:false}),
   createElement(ComboboxTrigger,{id:'pick-trigger'})),
  createElement('span',{id:'pick-value'},createElement(ComboboxValue)),
  createElement('span',{id:'pick-chosen'},createElement(ComboboxValue,null,value=>`Chosen: ${value ?? 'none'}`)),
  createElement(ComboboxContent,null,
   createElement(ComboboxList,null,
    createElement(ComboboxItem,{value:'apple'},'Apple'),
    createElement(ComboboxItem,{value:'pear'},'Pear'))));
 await act(async()=>{root.render(choices);});
 const trigger = document.getElementById('pick-trigger');
 const input = document.getElementById('pick-input');
 const content = () => document.querySelector('[data-slot=combobox-content]');
 assert.equal(trigger.getAttribute('aria-label'),'Show options');
 assert.equal(trigger.getAttribute('tabindex'),'-1','the chevron is out of the tab order');
 assert.equal(trigger.getAttribute('aria-expanded'),'false');
 assert.equal(document.getElementById('pick-value').textContent,'Pear','value shows the chosen text');
 assert.equal(document.getElementById('pick-chosen').textContent,'Chosen: pear','a function child receives the value');

 await click(dom,trigger);
 assert.equal(content().hidden,false,'the chevron opens the list');
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(document.activeElement===input,true,'focus moves to the input');
 await click(dom,trigger);
 assert.equal(content().hidden,true,'the chevron closes the list');
 assert.equal(trigger.getAttribute('aria-expanded'),'false');

 await click(dom,document.querySelector('[role=option][data-value=apple]'));
 assert.equal(document.getElementById('pick-value').textContent,'Apple','value follows the selection');
 await act(async()=>root.unmount());
}));

test('Combobox trigger can be disabled and renders as a labelled, non-tabbable control',()=>{
 const html = renderToStaticMarkup(createElement(Combobox,{disabled:true},createElement(ComboboxTrigger),createElement(ComboboxValue,null,'Fallback')));
 assert.match(html,/<button[^>]+disabled=""[^>]+data-slot="combobox-trigger"/);
 assert.match(html,/<button[^>]+aria-label="Show options"/);
 assert.match(html,/<span[^>]+data-slot="combobox-value"[^>]*>Fallback<\/span>/);
});

test('Combobox clear empties the selection and the search text, and is hidden when there is nothing to clear',()=>withDom(async dom=>{
 const document = dom.window.document;
 const root = createRoot(document.getElementById('root'));
 const changes = [];
 await act(async()=>{root.render(createElement(Combobox,{name:'fruit',defaultValue:'pear',onValueChange:next=>changes.push(next)},
  createElement(ComboboxInput,{id:'clear-input','aria-label':'Fruit',showClear:true}),
  createElement(ComboboxContent,null,
   createElement(ComboboxList,null,
    createElement(ComboboxItem,{value:'apple'},'Apple'),
    createElement(ComboboxItem,{value:'pear'},'Pear')))));});
 const input = document.getElementById('clear-input');
 const clear = () => document.querySelector('[data-slot=combobox-clear]');
 assert.equal(clear().hidden,false,'clear shows while a value is chosen');
 assert.equal(document.querySelector('[data-slot=combobox-trigger]').getAttribute('aria-label'),'Show options','the field shows its chevron by default');

 await click(dom,clear());
 assert.equal(input.value,'','the field is emptied');
 assert.equal(document.querySelector('input[name=fruit]').value,'');
 assert.equal(clear().hidden,true,'clear hides once there is nothing to clear');
 assert.equal(changes.at(-1),undefined,'the change reports no value');
 assert.equal(isActive(document,input),true,'focus returns to the input');
}));

test('Combobox with multiple selection toggles chips and removes them with the chip button or Backspace',()=>withDom(async dom=>{
 const document = dom.window.document;
 const root = createRoot(document.getElementById('root'));
 const fruits = {apple:'Apple',pear:'Pear',plum:'Plum'};
 function Picker(){
  const [values,setValues] = useState(['apple']);
  return createElement(Combobox,{multiple:true,value:values,onValueChange:setValues,name:'fruits'},
   createElement(ComboboxChips,null,
    values.map(value=>createElement(ComboboxChip,{key:value,value},fruits[value])),
    createElement(ComboboxChipsInput,{id:'chips-input','aria-label':'Fruits'})),
   createElement(ComboboxContent,null,
    createElement(ComboboxList,null,
     createElement(ComboboxCollection,null,
      Object.entries(fruits).map(([value,label])=>createElement(ComboboxItem,{key:value,value},label))))));
 }
 await act(async()=>{root.render(createElement(Picker));});
 const input = document.getElementById('chips-input');
 const option = value => document.querySelector(`[role=option][data-value="${value}"]`);
 const content = () => document.querySelector('[data-slot=combobox-content]');
 const hiddenValues = () => [...document.querySelectorAll('input[name=fruits]')].map(item=>item.value);
 const chips = () => [...document.querySelectorAll('[data-slot=combobox-chip]')].map(chip=>chip.dataset.value);
 assert.deepEqual(hiddenValues(),['apple']);
 assert.deepEqual(chips(),['apple']);
 assert.equal(document.querySelector('[role=listbox]').getAttribute('aria-multiselectable'),'true');

 await click(dom,input);
 assert.equal(content().hidden,false,'the list opens from the chips input');
 await click(dom,option('pear'));
 assert.equal(content().hidden,false,'the list stays open in multiple mode');
 assert.deepEqual(hiddenValues(),['apple','pear']);
 assert.deepEqual(chips(),['apple','pear'],'chips follow the selection');
 assert.equal(option('pear').getAttribute('aria-selected'),'true');
 assert.equal(isActive(document,input),true,'focus stays in the input');

 await click(dom,option('apple'));
 assert.deepEqual(hiddenValues(),['pear'],'choosing a selected option deselects it');

 await click(dom,document.querySelector('[data-value=pear] [data-slot=combobox-chip-remove]'));
 assert.deepEqual(hiddenValues(),[],'the chip remove button removes the value');
 assert.deepEqual(chips(),[]);

 await click(dom,option('plum'));
 await key(dom,input,'Backspace');
 assert.deepEqual(chips(),[],'Backspace on an empty search removes the last chip');
 assert.deepEqual(hiddenValues(),[]);
}));

test('server markup for the new Combobox parts renders the trigger, a hidden clear and linked chips',()=>{
 const html = renderToStaticMarkup(createElement(Combobox,{name:'fruit',defaultValue:'pear'},
  createElement(ComboboxInput,{showClear:true,'aria-label':'Fruit'}),
  createElement(ComboboxCollection,null,createElement(ComboboxItem,{value:'pear'},'Pear'))));
 assert.match(html,/<div[^>]+data-slot="input-group"/);
 assert.match(html,/<button[^>]+aria-label="Show options"[^>]+data-slot="combobox-trigger"/);
 assert.match(html,/<button[^>]+aria-label="Clear"[^>]+data-slot="combobox-clear"/);
 assert.match(html,/<div[^>]+data-slot="combobox-collection"[^>]+style="display:contents"/);
 const chips = renderToStaticMarkup(createElement(Combobox,{multiple:true,defaultValue:['pear'],name:'fruits'},
  createElement(ComboboxChips,null,createElement(ComboboxChip,{value:'pear'},'Pear'),createElement(ComboboxChipsInput,{'aria-label':'Fruits'}))));
 assert.match(chips,/<span[^>]+data-slot="combobox-chip"[^>]+data-value="pear"[^>]*>Pear<button[^>]+aria-label="Remove"/);
 assert.match(chips,/<input[^>]+data-slot="combobox-chip-input"[^>]+role="combobox"/);
 assert.match(chips,/<input[^>]+type="hidden"[^>]+name="[^"]*"[^>]+value="pear"|<input[^>]+value="pear"[^>]+type="hidden"/,'the value is submitted');
});

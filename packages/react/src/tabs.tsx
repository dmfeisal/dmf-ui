import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import type {ComponentPropsWithRef,KeyboardEvent as ReactKeyboardEvent} from 'react';

const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

export type TabsOrientation = 'horizontal'|'vertical';
export type TabsActivationMode = 'auto'|'manual';

type TabsContextValue = {
 base:string;
 value:string|undefined;
 choose:(value:string)=>void;
 orientation:TabsOrientation;
 activationMode:TabsActivationMode;
 tabbable:string|undefined;
 setTabbable:(value:string|undefined)=>void;
};

const TabsContext = createContext<TabsContextValue|null>(null);

function useTabs(){
 const context = useContext(TabsContext);
 if(!context) throw new Error('Tabs parts must be rendered inside Tabs.');
 return context;
}

// encodeURIComponent keeps the id free of whitespace, so aria-controls and aria-labelledby stay single idrefs.
const tabId = (base:string,value:string)=>`${base}-tab-${encodeURIComponent(value)}`;
const panelId = (base:string,value:string)=>`${base}-panel-${encodeURIComponent(value)}`;

// Only the tabs that belong to this list, so a nested Tabs never changes its parent's focus order.
function ownTabs(list:HTMLElement){
 return Array.from(list.querySelectorAll<HTMLButtonElement>('[role=tab]:not(:disabled)'))
  .filter(tab=>tab.closest('[role=tablist]')===list);
}

export type TabsProps = Omit<ComponentPropsWithRef<'div'>,'defaultValue'> & {
 value?:string;
 defaultValue?:string;
 onValueChange?:(value:string)=>void;
 orientation?:TabsOrientation;
 activationMode?:TabsActivationMode;
};

/**
 * Tabs with a native tablist, tab and tabpanel roles. Selection is controlled with value/onValueChange or
 * uncontrolled with defaultValue. Arrow keys (Up/Down when vertical, mirrored in right-to-left lists), Home and
 * End move focus; with activationMode "auto" (the default) moving focus also selects the tab.
 */
export function Tabs({value,defaultValue,onValueChange,orientation='horizontal',activationMode='auto',className,children,...props}:TabsProps){
 if(!['horizontal','vertical'].includes(orientation)) throw Error('Tabs received an unsupported orientation.');
 if(!['auto','manual'].includes(activationMode)) throw Error('Tabs received an unsupported activationMode.');
 const base = useId();
 const controlled = value !== undefined;
 const [internal,setInternal] = useState<string|undefined>(defaultValue);
 const current = controlled ? value : internal;
 const [tabbable,setTabbable] = useState<string|undefined>(undefined);

 const choose = (next:string)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onValueChange?.(next);
 };

 return <TabsContext.Provider value={{base,value:current,choose,orientation,activationMode,tabbable,setTabbable}}>
  <div {...props} data-slot="tabs" data-orientation={orientation} className={join('group/tabs flex min-w-0 gap-2',orientation==='horizontal'?'flex-col':'flex-row',className)}>
   {children}
  </div>
 </TabsContext.Provider>;
}

export type TabsListProps = Omit<ComponentPropsWithRef<'div'>,'role'> & {variant?:'default'|'line'};

export function TabsList({variant='default',className,onKeyDown,ref,children,...props}:TabsListProps){
 const tabs = useTabs();
 const listRef = useRef<HTMLDivElement|null>(null);
 const setRef = (node:HTMLDivElement|null)=>{
  listRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDivElement|null}).current = node;
 };

 // The tab that receives Tab-key focus: the selected one when it is enabled, otherwise the first enabled one.
 useEffect(()=>{
  const list = listRef.current;
  if(!list) return;
  const enabled = ownTabs(list).map(tab=>tab.dataset.value ?? '');
  const next = tabs.value!==undefined && enabled.includes(tabs.value) ? tabs.value : enabled[0];
  if(next!==tabs.tabbable) tabs.setTabbable(next);
 });

 const onListKeyDown = (event:ReactKeyboardEvent<HTMLDivElement>)=>{
  onKeyDown?.(event);
  if(event.defaultPrevented) return;
  const list = listRef.current;
  if(!list) return;
  const tabList = ownTabs(list);
  const index = tabList.indexOf(event.target as HTMLButtonElement);
  if(index<0) return;
  const vertical = tabs.orientation==='vertical';
  const rtl = getComputedStyle(list).direction==='rtl';
  const previousKey = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
  const nextKey = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
  let target:number|undefined;
  if(event.key===previousKey) target = (index-1+tabList.length)%tabList.length;
  else if(event.key===nextKey) target = (index+1)%tabList.length;
  else if(event.key==='Home') target = 0;
  else if(event.key==='End') target = tabList.length-1;
  if(target===undefined) return;
  event.preventDefault();
  const next = tabList[target];
  next.focus();
  if(tabs.activationMode==='auto' && next.dataset.value) tabs.choose(next.dataset.value);
 };

 return <div {...props} ref={setRef} role="tablist" aria-orientation={tabs.orientation} data-slot="tabs-list" data-variant={variant} data-orientation={tabs.orientation} onKeyDown={onListKeyDown}
  className={join('inline-flex w-fit items-center justify-center text-muted-foreground',variant==='default'?'h-9 rounded-lg bg-muted p-[3px]':'gap-1 bg-transparent',tabs.orientation==='vertical'&&'h-fit flex-col',className)}>
  {children}
 </div>;
}

export type TabsTriggerProps = Omit<ComponentPropsWithRef<'button'>,'type'|'role'|'value'> & {value:string};

export function TabsTrigger({value,disabled=false,onClick,className,children,...props}:TabsTriggerProps){
 const tabs = useTabs();
 if(!value) throw Error('TabsTrigger needs a nonempty value.');
 const selected = tabs.value===value;
 // Before the list's effect has run, the selected tab is the only one that can be reached with Tab.
 const reachable = tabs.tabbable===undefined ? selected : tabs.tabbable===value;
 return <button {...props} type="button" role="tab" id={tabId(tabs.base,value)} aria-controls={panelId(tabs.base,value)} aria-selected={selected} tabIndex={reachable?0:-1} disabled={disabled} data-slot="tabs-trigger" data-value={value} data-state={selected?'active':'inactive'} data-orientation={tabs.orientation}
  className={join('relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2 py-1 text-sm font-medium text-foreground/60 transition-all hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',tabs.orientation==='vertical'&&'w-full justify-start',className)}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented&&!disabled)tabs.choose(value);}}>
  {children}
 </button>;
}

export type TabsContentProps = Omit<ComponentPropsWithRef<'div'>,'role'> & {value:string};

export function TabsContent({value,className,children,...props}:TabsContentProps){
 const tabs = useTabs();
 if(!value) throw Error('TabsContent needs a nonempty value.');
 const selected = tabs.value===value;
 // Inactive panels stay in the DOM with hidden, as the Astro tabs do, so aria-controls always resolves.
 return <div {...props} role="tabpanel" id={panelId(tabs.base,value)} aria-labelledby={tabId(tabs.base,value)} tabIndex={0} hidden={!selected} data-slot="tabs-content" data-value={value} data-state={selected?'active':'inactive'} className={join('flex-1 text-sm outline-none',className)}>
  {children}
 </div>;
}

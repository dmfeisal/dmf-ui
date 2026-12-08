import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import type {ComponentPropsWithRef,KeyboardEvent as ReactKeyboardEvent,ReactNode} from 'react';
import {assertPlacement,placementStyle} from './placement';
import type {Align,Side} from './placement';

const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

const itemSelector = '[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio]';
const focusableSelector = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

// Items of one menu only; a submenu's items belong to the submenu.
function menuItems(menu:HTMLElement){
 return Array.from(menu.querySelectorAll<HTMLElement>(itemSelector))
  .filter(item=>item.closest('[role=menu]')===menu && item.getAttribute('aria-disabled')!=='true');
}

function moveWithinMenu(event:ReactKeyboardEvent<HTMLElement>, menu:HTMLElement){
 const items = menuItems(menu);
 if(items.length===0) return false;
 const index = items.indexOf(event.target as HTMLElement);
 let target:number|undefined;
 if(event.key==='ArrowDown') target = index<0 ? 0 : (index+1)%items.length;
 else if(event.key==='ArrowUp') target = index<0 ? items.length-1 : (index-1+items.length)%items.length;
 else if(event.key==='Home') target = 0;
 else if(event.key==='End') target = items.length-1;
 if(target===undefined) return false;
 event.preventDefault();
 items[target].focus();
 return true;
}

type DropdownContextValue = {
 base:string;
 open:boolean;
 setOpen:(open:boolean)=>void;
 closeMenu:()=>void;
 triggerRef:{current:HTMLButtonElement|null};
 rootRef:{current:HTMLDivElement|null};
};

const DropdownContext = createContext<DropdownContextValue|null>(null);

function useDropdown(){
 const context = useContext(DropdownContext);
 if(!context) throw new Error('DropdownMenu parts must be rendered inside DropdownMenu.');
 return context;
}

type SubContextValue = {
 base:string;
 open:boolean;
 setOpen:(open:boolean)=>void;
 triggerRef:{current:HTMLElement|null};
};

const SubContext = createContext<SubContextValue|null>(null);

function useSub(){
 const context = useContext(SubContext);
 if(!context) throw new Error('DropdownMenuSubTrigger and DropdownMenuSubContent must be rendered inside DropdownMenuSub.');
 return context;
}

export type DropdownMenuProps = {
 open?:boolean;
 defaultOpen?:boolean;
 onOpenChange?:(open:boolean)=>void;
 children?:ReactNode;
};

/**
 * Menu opened from its trigger. The menu renders in place, positioned against the trigger, and is always mounted
 * and hidden while closed. Arrow keys, Home and End move between enabled items; Escape closes and returns focus to
 * the trigger, and Tab closes it and returns focus to the trigger. A pointer press outside, or focus leaving the menu, closes it. Choosing an item closes the menu;
 * checkbox and radio items stay open. Controlled with open and onOpenChange, or uncontrolled with defaultOpen.
 */
export function DropdownMenu({open,defaultOpen=false,onOpenChange,children}:DropdownMenuProps){
 const base = useId();
 const controlled = open !== undefined;
 const [internal,setInternal] = useState(defaultOpen);
 const current = controlled ? open : internal;
 const rootRef = useRef<HTMLDivElement|null>(null);
 const triggerRef = useRef<HTMLButtonElement|null>(null);
 const setOpen = (next:boolean)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onOpenChange?.(next);
 };
 const closeMenu = ()=>{
  setOpen(false);
  triggerRef.current?.focus();
 };

 useEffect(()=>{
  if(!current) return;
  const onPointerDown = (event:PointerEvent)=>{
   const root = rootRef.current;
   if(root && !root.contains(event.target as Node)) setOpen(false);
  };
  document.addEventListener('pointerdown',onPointerDown);
  return ()=>document.removeEventListener('pointerdown',onPointerDown);
 });

 return <DropdownContext.Provider value={{base,open:current,setOpen,closeMenu,triggerRef,rootRef}}>
  <div ref={rootRef} data-slot="dropdown-menu" data-state={current ? 'open' : 'closed'} className="relative inline-block"
   onBlur={event=>{
    const next = event.relatedTarget as Node|null;
    if(current && next && rootRef.current && !rootRef.current.contains(next)) setOpen(false);
   }}>
   {children}
  </div>
 </DropdownContext.Provider>;
}

/** Renders nothing. The menu stays in place, so there is no portal; the part exists for shadcn's shape. */
export function DropdownMenuPortal({children}:{children?:ReactNode}){
 return <>{children}</>;
}

export type DropdownMenuTriggerProps = Omit<ComponentPropsWithRef<'button'>,'type'>;

export function DropdownMenuTrigger({onClick,onKeyDown,ref,className,children,...props}:DropdownMenuTriggerProps){
 const dropdown = useDropdown();
 const setRef = (node:HTMLButtonElement|null)=>{
  dropdown.triggerRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLButtonElement|null}).current = node;
 };
 return <button {...props} ref={setRef} type="button" aria-haspopup="menu" aria-expanded={dropdown.open} aria-controls={dropdown.open ? `${dropdown.base}-content` : undefined} data-slot="dropdown-menu-trigger" data-state={dropdown.open ? 'open' : 'closed'}
  className={className}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)dropdown.setOpen(!dropdown.open);}}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented) return;
   if(event.key==='ArrowDown' || event.key==='ArrowUp'){
    event.preventDefault();
    dropdown.setOpen(true);
   }
  }}>
  {children}
 </button>;
}

export type DropdownMenuContentProps = ComponentPropsWithRef<'div'> & {
 side?:Side;
 align?:Align;
 sideOffset?:number;
 alignOffset?:number;
};

export function DropdownMenuContent({side='bottom',align='start',sideOffset=4,alignOffset=0,className,style,onKeyDown,ref,children,...props}:DropdownMenuContentProps){
 const dropdown = useDropdown();
 assertPlacement(side,align);
 const nodeRef = useRef<HTMLDivElement|null>(null);
 const setRef = (node:HTMLDivElement|null)=>{
  nodeRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDivElement|null}).current = node;
 };
 useEffect(()=>{
  if(!dropdown.open) return;
  const node = nodeRef.current;
  if(!node) return;
  const [first] = menuItems(node);
  (first ?? node).focus();
 },[dropdown.open]);
 const placement = placementStyle(side,align,sideOffset,alignOffset);
 return <div {...props} ref={setRef} id={`${dropdown.base}-content`} role="menu" tabIndex={-1} hidden={!dropdown.open} aria-orientation="vertical"
  data-slot="dropdown-menu-content" data-side={side} data-align={align} data-state={dropdown.open ? 'open' : 'closed'}
  style={{...placement,...style}}
  className={join('absolute z-50 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none',className)}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented) return;
   if(event.key==='Escape'){event.preventDefault();dropdown.closeMenu();return;}
   if(event.key==='Tab'){event.preventDefault();dropdown.closeMenu();return;}
   if(nodeRef.current) moveWithinMenu(event,nodeRef.current);
  }}>
  {children}
 </div>;
}

export type DropdownMenuGroupProps = ComponentPropsWithRef<'div'>;
export function DropdownMenuGroup({className,...props}:DropdownMenuGroupProps){
 return <div {...props} role="group" data-slot="dropdown-menu-group" className={className} />;
}

export type DropdownMenuLabelProps = ComponentPropsWithRef<'div'> & {inset?:boolean};
export function DropdownMenuLabel({inset=false,className,...props}:DropdownMenuLabelProps){
 return <div {...props} data-slot="dropdown-menu-label" data-inset={inset||undefined} className={join('px-2 py-1.5 text-sm font-medium',inset&&'pl-8',className)} />;
}

export type DropdownMenuItemProps = ComponentPropsWithRef<'div'> & {
 variant?:'default'|'destructive';
 inset?:boolean;
 disabled?:boolean;
};

export function DropdownMenuItem({variant='default',inset=false,disabled=false,className,onClick,onKeyDown,children,...props}:DropdownMenuItemProps){
 if(variant!=='default' && variant!=='destructive') throw Error('DropdownMenuItem received an unsupported variant.');
 const dropdown = useDropdown();
 return <div {...props} role="menuitem" tabIndex={-1} aria-disabled={disabled || undefined} data-disabled={disabled || undefined} data-slot="dropdown-menu-item" data-variant={variant} data-inset={inset||undefined}
  className={join('relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50',variant==='destructive'&&'text-destructive focus:bg-destructive/10',inset&&'pl-8',className)}
  onClick={event=>{
   onClick?.(event);
   if(disabled || event.defaultPrevented) return;
   dropdown.closeMenu();
  }}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented) return;
   if(event.key==='Enter' || event.key===' '){event.preventDefault();event.currentTarget.click();}
  }}>
  {children}
 </div>;
}

export type DropdownMenuCheckboxItemProps = ComponentPropsWithRef<'div'> & {
 checked?:boolean;
 onCheckedChange?:(checked:boolean)=>void;
 disabled?:boolean;
 inset?:boolean;
};

export function DropdownMenuCheckboxItem({checked=false,onCheckedChange,disabled=false,inset=false,className,onClick,onKeyDown,children,...props}:DropdownMenuCheckboxItemProps){
 const toggle = ()=>{
  if(!disabled) onCheckedChange?.(!checked);
 };
 return <div {...props} role="menuitemcheckbox" aria-checked={checked} tabIndex={-1} aria-disabled={disabled || undefined} data-disabled={disabled || undefined} data-state={checked ? 'checked' : 'unchecked'} data-inset={inset||undefined} data-slot="dropdown-menu-checkbox-item"
  className={join('relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50',className)}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)toggle();}}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented) return;
   if(event.key==='Enter' || event.key===' '){event.preventDefault();event.currentTarget.click();}
  }}>
  <span data-slot="dropdown-menu-checkbox-item-indicator" className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center" aria-hidden="true">{checked ? '✓' : null}</span>
  {children}
 </div>;
}

export type DropdownMenuRadioGroupProps = ComponentPropsWithRef<'div'> & {
 value?:string;
 defaultValue?:string;
 onValueChange?:(value:string)=>void;
};

type RadioGroupValue = {value:string|undefined;choose:(value:string)=>void};
const RadioGroupContext = createContext<RadioGroupValue|null>(null);

export function DropdownMenuRadioGroup({value,defaultValue,onValueChange,className,children,...props}:DropdownMenuRadioGroupProps){
 const controlled = value !== undefined;
 const [internal,setInternal] = useState<string|undefined>(defaultValue);
 const current = controlled ? value : internal;
 const choose = (next:string)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onValueChange?.(next);
 };
 return <RadioGroupContext.Provider value={{value:current,choose}}>
  <div {...props} role="group" data-slot="dropdown-menu-radio-group" className={className}>{children}</div>
 </RadioGroupContext.Provider>;
}

export type DropdownMenuRadioItemProps = ComponentPropsWithRef<'div'> & {value:string;disabled?:boolean;inset?:boolean};

export function DropdownMenuRadioItem({value,disabled=false,inset=false,className,onClick,onKeyDown,children,...props}:DropdownMenuRadioItemProps){
 const group = useContext(RadioGroupContext);
 if(!group) throw new Error('DropdownMenuRadioItem must be rendered inside DropdownMenuRadioGroup.');
 if(!value) throw Error('DropdownMenuRadioItem needs a nonempty value.');
 const checked = group.value===value;
 return <div {...props} role="menuitemradio" aria-checked={checked} tabIndex={-1} aria-disabled={disabled || undefined} data-disabled={disabled || undefined} data-state={checked ? 'checked' : 'unchecked'} data-inset={inset||undefined} data-slot="dropdown-menu-radio-item"
  className={join('relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50',className)}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented && !disabled)group.choose(value);}}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented) return;
   if(event.key==='Enter' || event.key===' '){event.preventDefault();event.currentTarget.click();}
  }}>
  <span data-slot="dropdown-menu-radio-item-indicator" className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center" aria-hidden="true">{checked ? '•' : null}</span>
  {children}
 </div>;
}

export type DropdownMenuSeparatorProps = ComponentPropsWithRef<'div'>;
export function DropdownMenuSeparator({className,...props}:DropdownMenuSeparatorProps){
 return <div {...props} role="separator" data-slot="dropdown-menu-separator" className={join('-mx-1 my-1 h-px bg-border',className)} />;
}

export type DropdownMenuShortcutProps = ComponentPropsWithRef<'span'>;
export function DropdownMenuShortcut({className,...props}:DropdownMenuShortcutProps){
 return <span {...props} data-slot="dropdown-menu-shortcut" className={join('ml-auto text-xs tracking-widest text-muted-foreground',className)} />;
}

export type DropdownMenuSubProps = {open?:boolean;defaultOpen?:boolean;onOpenChange?:(open:boolean)=>void;children?:ReactNode};

/** A submenu. It opens from its SubTrigger and is positioned to the trailing side of that trigger. */
export function DropdownMenuSub({open,defaultOpen=false,onOpenChange,children}:DropdownMenuSubProps){
 const base = useId();
 const controlled = open !== undefined;
 const [internal,setInternal] = useState(defaultOpen);
 const current = controlled ? open : internal;
 const triggerRef = useRef<HTMLElement|null>(null);
 const setOpen = (next:boolean)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onOpenChange?.(next);
 };
 return <SubContext.Provider value={{base,open:current,setOpen,triggerRef}}>
  <div data-slot="dropdown-menu-sub" data-state={current ? 'open' : 'closed'} className="relative">{children}</div>
 </SubContext.Provider>;
}

export type DropdownMenuSubTriggerProps = ComponentPropsWithRef<'div'> & {inset?:boolean;disabled?:boolean};

export function DropdownMenuSubTrigger({inset=false,disabled=false,className,onClick,onKeyDown,ref,children,...props}:DropdownMenuSubTriggerProps){
 const sub = useSub();
 const setRef = (node:HTMLDivElement|null)=>{
  sub.triggerRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDivElement|null}).current = node;
 };
 return <div {...props} ref={setRef} role="menuitem" tabIndex={-1} aria-haspopup="menu" aria-expanded={sub.open} aria-controls={sub.open ? `${sub.base}-content` : undefined} aria-disabled={disabled || undefined} data-disabled={disabled || undefined} data-state={sub.open ? 'open' : 'closed'} data-slot="dropdown-menu-sub-trigger" data-inset={inset||undefined}
  className={join('flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50',inset&&'pl-8',className)}
  onClick={event=>{onClick?.(event);if(!disabled && !event.defaultPrevented)sub.setOpen(!sub.open);}}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented || disabled) return;
   if(event.key==='ArrowRight' || event.key==='Enter' || event.key===' '){event.preventDefault();sub.setOpen(true);}
  }}>
  {children}
 </div>;
}

export type DropdownMenuSubContentProps = ComponentPropsWithRef<'div'> & {
 side?:Side;
 align?:Align;
 sideOffset?:number;
 alignOffset?:number;
};

export function DropdownMenuSubContent({side='right',align='start',sideOffset=0,alignOffset=-3,className,style,onKeyDown,ref,children,...props}:DropdownMenuSubContentProps){
 assertPlacement(side,align);
 const sub = useSub();
 const nodeRef = useRef<HTMLDivElement|null>(null);
 const setRef = (node:HTMLDivElement|null)=>{
  nodeRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDivElement|null}).current = node;
 };
 useEffect(()=>{
  if(!sub.open) return;
  const node = nodeRef.current;
  if(!node) return;
  const [first] = menuItems(node);
  (first ?? node).focus();
 },[sub.open]);
 const close = ()=>{
  sub.setOpen(false);
  sub.triggerRef.current?.focus();
 };
 return <div {...props} ref={setRef} id={`${sub.base}-content`} role="menu" tabIndex={-1} hidden={!sub.open} aria-orientation="vertical" data-slot="dropdown-menu-sub-content" data-state={sub.open ? 'open' : 'closed'}
  style={{...placementStyle(side,align,sideOffset,alignOffset),...style}}
  className={join('absolute z-50 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-lg outline-none',className)}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(event.defaultPrevented) return;
   // Handled here so the parent menu does not also act on these keys.
   if(event.key==='Escape' || event.key==='ArrowLeft'){event.preventDefault();event.stopPropagation();close();return;}
   if(nodeRef.current && moveWithinMenu(event,nodeRef.current)) event.stopPropagation();
  }}>
  {children}
 </div>;
}

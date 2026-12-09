import {createContext,useCallback,useContext,useId,useLayoutEffect,useRef,useState} from 'react';
import type {ComponentPropsWithoutRef,KeyboardEvent,ReactNode,RefObject} from 'react';
import {CheckIcon,ChevronDownIcon} from './icons';
import {join,useControllableState} from './shared';

type ItemInfo = {text:string;visible:boolean};
type ComboboxContextValue = {
 value:string|undefined;
 choose:(value:string)=>void;
 open:boolean;
 setOpen:(open:boolean)=>void;
 query:string|null;
 setQuery:(query:string|null)=>void;
 active:string|null;
 setActive:(value:string|null)=>void;
 items:Record<string,ItemInfo>;
 report:(value:string,info:ItemInfo|null)=>void;
 visibleCount:number;
 rootRef:RefObject<HTMLDivElement|null>;
 inputRef:RefObject<HTMLInputElement|null>;
 baseId:string;
 inputId:string;
 listId:string;
 disabled:boolean;
};
const ComboboxContext = createContext<ComboboxContextValue|null>(null);
function useCombobox(){
 const context = useContext(ComboboxContext);
 if(!context) throw new Error('Combobox parts must be rendered inside Combobox.');
 return context;
}
const optionId = (baseId:string,value:string) => `${baseId}-option-${value.replace(/[^A-Za-z0-9_-]/g,'_')}`;

// A single-select combobox. Items filter by their text as the user types; the option text is the children of
// ComboboxItem, or textValue when the children are not plain text. The input shows the chosen option's text.
export type ComboboxProps = Omit<ComponentPropsWithoutRef<'div'>,'defaultValue'> & {
 value?:string;
 defaultValue?:string;
 onValueChange?:(value:string)=>void;
 name?:string;
 disabled?:boolean;
};
export function Combobox({value,defaultValue,onValueChange,name,disabled=false,className,children,...props}:ComboboxProps){
 const baseId = useId();
 const [selected,choose] = useControllableState<string|undefined>(value,defaultValue,next=>{if(next!==undefined)onValueChange?.(next);});
 const [open,setOpenState] = useState(false);
 // null means the input shows the chosen option's text; a string is what the user has typed.
 const [query,setQuery] = useState<string|null>(null);
 const [active,setActive] = useState<string|null>(null);
 const [items,setItems] = useState<Record<string,ItemInfo>>({});
 const rootRef = useRef<HTMLDivElement|null>(null);
 const inputRef = useRef<HTMLInputElement|null>(null);
 const report = useCallback((itemValue:string,info:ItemInfo|null)=>setItems(previous=>{
  if(info===null){
   if(!(itemValue in previous)) return previous;
   const next = {...previous};
   delete next[itemValue];
   return next;
  }
  const existing = previous[itemValue];
  if(existing&&existing.text===info.text&&existing.visible===info.visible) return previous;
  return {...previous,[itemValue]:info};
 }),[]);
 const visibleCount = Object.values(items).filter(item=>item.visible).length;
 const select = (next:string) => {
  choose(next);
  setQuery(null);
  setActive(null);
  setOpenState(false);
  inputRef.current?.focus();
 };
 const setOpen = (next:boolean) => {
  setOpenState(next);
  if(!next){setQuery(null);setActive(null);}
 };
 return <ComboboxContext.Provider value={{value:selected,choose:select,open,setOpen,query,setQuery,active,setActive,items,report,visibleCount,rootRef,inputRef,baseId,inputId:`${baseId}-input`,listId:`${baseId}-list`,disabled}}>
  <div {...props} ref={rootRef} data-slot="combobox" data-open={open?'':undefined} className={join('dmf-combobox',className)}>
   {children}
   {name!==undefined&&<input type="hidden" name={name} value={selected??''}/>}
  </div>
 </ComboboxContext.Provider>;
}

export type ComboboxInputProps = ComponentPropsWithoutRef<'input'>;
export function ComboboxInput({id,className,disabled=false,onBlur,onClick,onChange,onKeyDown,...props}:ComboboxInputProps){
 const ctx = useCombobox();
 const selectedText = ctx.value!==undefined ? (ctx.items[ctx.value]?.text ?? '') : '';
 const handleKeyDown = (event:KeyboardEvent<HTMLInputElement>) => {
  onKeyDown?.(event);
  if(event.defaultPrevented||ctx.disabled) return;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   event.preventDefault();
   if(!ctx.open){ctx.setOpen(true);return;}
   const options = [...(ctx.rootRef.current?.querySelectorAll<HTMLElement>('[role=option]:not([hidden]):not([aria-disabled=true])')??[])];
   if(!options.length) return;
   const index = options.findIndex(option=>option.dataset.value===ctx.active);
   const delta = event.key==='ArrowDown'?1:-1;
   const next = index<0 ? (delta>0?0:options.length-1) : (index+delta+options.length)%options.length;
   ctx.setActive(options[next].dataset.value ?? null);
  } else if(event.key==='Enter'){
   if(ctx.open&&ctx.active!==null){event.preventDefault();ctx.choose(ctx.active);}
  } else if(event.key==='Escape'){
   if(ctx.open){event.preventDefault();event.stopPropagation();ctx.setOpen(false);}
  }
 };
 return <input {...props} ref={ctx.inputRef} id={id??ctx.inputId} type="text" role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={ctx.open} aria-controls={ctx.listId}
  aria-activedescendant={ctx.open&&ctx.active!==null?optionId(ctx.baseId,ctx.active):undefined}
  disabled={ctx.disabled||disabled} value={ctx.query??selectedText} data-slot="combobox-input" className={join('dmf-react-input border-input focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base shadow-xs focus-visible:ring-3 w-full min-w-0 outline-none disabled:opacity-50',className)}
  onChange={event=>{onChange?.(event);ctx.setQuery(event.currentTarget.value);ctx.setOpen(true);ctx.setActive(null);}}
  onClick={event=>{onClick?.(event);if(!ctx.disabled)ctx.setOpen(true);}}
  onKeyDown={handleKeyDown}
  onBlur={event=>{onBlur?.(event);const next = event.relatedTarget as Node|null;if(!ctx.rootRef.current?.contains(next))ctx.setOpen(false);}}/>;
}

export type ComboboxTriggerProps = Omit<ComponentPropsWithoutRef<'button'>,'type'>;
// The chevron button opens and closes the list. It stays out of the tab order: keyboard users open the list with the
// arrow keys on the input, which keeps focus. Clicking it moves focus to the input, as the Astro trigger does.
export function ComboboxTrigger({className,children,onClick,onMouseDown,'aria-label':ariaLabel='Show options',...props}:ComboboxTriggerProps){
 const ctx = useCombobox();
 const disabled = ctx.disabled || props.disabled === true;
 return <button {...props} type="button" tabIndex={-1} disabled={disabled} aria-label={ariaLabel} aria-expanded={ctx.open} aria-controls={ctx.listId} data-slot="combobox-trigger" data-open={ctx.open?'':undefined}
  onMouseDown={event=>{onMouseDown?.(event);event.preventDefault();}}
  onClick={event=>{onClick?.(event);if(disabled||event.defaultPrevented)return;ctx.setOpen(!ctx.open);ctx.inputRef.current?.focus();}}
  className={join('inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',className)}>
  {children}
  <ChevronDownIcon className="pointer-events-none" aria-hidden="true"/>
 </button>;
}

export type ComboboxValueProps = Omit<ComponentPropsWithoutRef<'span'>,'children'> & {children?:ReactNode|((value:string|undefined)=>ReactNode)};
// Shows the chosen option's text anywhere inside the Combobox. A function child receives the chosen value instead.
export function ComboboxValue({children,className,...props}:ComboboxValueProps){
 const ctx = useCombobox();
 const text = ctx.value!==undefined ? (ctx.items[ctx.value]?.text ?? ctx.value) : '';
 const content = typeof children==='function' ? children(ctx.value) : (children ?? text);
 return <span {...props} data-slot="combobox-value" className={join('min-w-0 truncate',className)}>{content}</span>;
}

export type ComboboxContentProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxContent({className,children,...props}:ComboboxContentProps){
 const ctx = useCombobox();
 return <div {...props} data-slot="combobox-content" data-combobox-popup="" data-open={ctx.open?'':undefined} hidden={!ctx.open} className={join('bg-popover text-popover-foreground ring-foreground/10 w-full rounded-lg p-1 shadow-md ring-1',className)}>{children}</div>;
}

export type ComboboxListProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxList({className,...props}:ComboboxListProps){
 const ctx = useCombobox();
 return <div {...props} role="listbox" id={ctx.listId} data-slot="combobox-list" className={join('max-h-72 scroll-py-1 overflow-y-auto outline-none',className)}/>;
}

export type ComboboxItemProps = Omit<ComponentPropsWithoutRef<'div'>,'children'> & {value:string;textValue?:string;disabled?:boolean;children?:ReactNode};
export function ComboboxItem({value,textValue,disabled=false,children,className,onMouseDown,onMouseEnter,onClick,...props}:ComboboxItemProps){
 const ctx = useCombobox();
 const text = textValue ?? (typeof children==='string'||typeof children==='number' ? String(children) : value);
 const filter = (ctx.query??'').trim().toLowerCase();
 const visible = filter==='' || text.toLowerCase().includes(filter);
 const report = ctx.report;
 useLayoutEffect(()=>{report(value,{text,visible});},[report,value,text,visible]);
 useLayoutEffect(()=>()=>report(value,null),[report,value]);
 const selected = ctx.value===value;
 return <div {...props} id={optionId(ctx.baseId,value)} role="option" aria-selected={selected} aria-disabled={disabled||undefined} data-value={value} data-slot="combobox-item" data-active={ctx.active===value?'':undefined} data-disabled={disabled?'':undefined} hidden={!visible}
  className={join('relative flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-hidden select-none data-[active]:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50',className)}
  onMouseDown={event=>{event.preventDefault();onMouseDown?.(event);}}
  onMouseEnter={event=>{onMouseEnter?.(event);if(!disabled)ctx.setActive(value);}}
  onClick={event=>{onClick?.(event);if(!disabled)ctx.choose(value);}}>
  {children??text}
  <CheckIcon className="dmf-combobox-check ms-auto size-4" aria-hidden="true"/>
 </div>;
}

export type ComboboxGroupProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxGroup(props:ComboboxGroupProps){return <div role="group" {...props} data-slot="combobox-group"/>;}
export type ComboboxLabelProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxLabel({className,...props}:ComboboxLabelProps){return <div {...props} data-slot="combobox-label" className={join('text-muted-foreground px-2 py-1.5 text-xs',className)}/>;}
export type ComboboxSeparatorProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxSeparator({className,...props}:ComboboxSeparatorProps){return <div role="separator" {...props} data-slot="combobox-separator" className={join('bg-border -mx-1 my-1 h-px',className)}/>;}

export type ComboboxEmptyProps = ComponentPropsWithoutRef<'div'>;
// Shown while the list is open and no option matches.
export function ComboboxEmpty({className,...props}:ComboboxEmptyProps){
 const ctx = useCombobox();
 const shown = ctx.open && ctx.visibleCount===0;
 return <div {...props} data-slot="combobox-empty" hidden={!shown} className={join('text-muted-foreground py-2 text-center text-sm',className)}/>;
}

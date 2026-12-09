import {createContext,useCallback,useContext,useId,useLayoutEffect,useRef,useState} from 'react';
import type {ComponentPropsWithoutRef,CSSProperties,KeyboardEvent,MouseEvent,ReactNode,RefObject} from 'react';
import {CheckIcon,ChevronDownIcon,XIcon} from './icons';
import {join,useControllableState} from './shared';

type ItemInfo = {text:string;visible:boolean};
type ComboboxContextValue = {
 multiple:boolean;
 values:string[];
 isSelected:(value:string)=>boolean;
 choose:(value:string)=>void;
 remove:(value:string)=>void;
 clear:()=>void;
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
const stopButtonFocusSteal = (event:MouseEvent) => event.preventDefault();

// Combobox is single-select by default. With `multiple`, the value is a list: choosing an option toggles it, the list
// stays open, and the search text clears. Items filter by their text as the user types; the option text is the
// children of ComboboxItem, or textValue when the children are not plain text.
type ComboboxBaseProps = Omit<ComponentPropsWithoutRef<'div'>,'defaultValue'> & {
 name?:string;
 disabled?:boolean;
};
export type ComboboxSingleProps = {
 multiple?:false;
 value?:string;
 defaultValue?:string;
 onValueChange?:(value:string|undefined)=>void;
};
export type ComboboxMultipleProps = {
 multiple:true;
 value?:string[];
 defaultValue?:string[];
 onValueChange?:(value:string[])=>void;
};
export type ComboboxProps = ComboboxBaseProps & (ComboboxSingleProps|ComboboxMultipleProps);

function toList(value:string|string[]|undefined):string[]|undefined{
 if(value===undefined) return undefined;
 if(Array.isArray(value)) return value;
 return value===''?[]:[value];
}

export function Combobox(props:ComboboxProps){
 const {multiple=false,value,defaultValue,onValueChange,name,disabled=false,className,children,...rest} = props as ComboboxBaseProps & {multiple?:boolean;value?:string|string[];defaultValue?:string|string[];onValueChange?:(next:never)=>void};
 const baseId = useId();
 const emit = onValueChange as ((next:string[]|string|undefined)=>void)|undefined;
 const [values,setValues] = useControllableState<string[]>(toList(value),toList(defaultValue)??[],next=>{
  emit?.(multiple ? next : next[0]);
 });
 const [open,setOpenState] = useState(false);
 // null means the input shows the chosen text; a string is what the user has typed.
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
 const focusInput = () => inputRef.current?.focus();
 const choose = (next:string) => {
  if(multiple){
   setValues(values.includes(next) ? values.filter(item=>item!==next) : [...values,next]);
   setQuery(null);
   setActive(null);
   focusInput();
   return;
  }
  setValues([next]);
  setQuery(null);
  setActive(null);
  setOpenState(false);
  focusInput();
 };
 const remove = (next:string) => {
  setValues(values.filter(item=>item!==next));
  focusInput();
 };
 const clear = () => {
  setValues([]);
  setQuery(null);
  setActive(null);
  if(!multiple) setOpenState(false);
  focusInput();
 };
 const setOpen = (next:boolean) => {
  setOpenState(next);
  if(!next){setQuery(null);setActive(null);}
 };
 return <ComboboxContext.Provider value={{multiple,values,isSelected:item=>values.includes(item),choose,remove,clear,open,setOpen,query,setQuery,active,setActive,items,report,visibleCount,rootRef,inputRef,baseId,inputId:`${baseId}-input`,listId:`${baseId}-list`,disabled}}>
  <div {...rest} ref={rootRef} data-slot="combobox" data-open={open?'':undefined} className={join('dmf-combobox',className)}>
   {children}
   {name!==undefined&&(values.length ? values.map(item=><input key={item} type="hidden" name={name} value={item}/>) : (!multiple&&<input type="hidden" name={name} value=""/>))}
  </div>
 </ComboboxContext.Provider>;
}

type SearchInputProps = ComponentPropsWithoutRef<'input'> & {base:string};
// The text field shared by ComboboxInput and ComboboxChipsInput: role=combobox, arrow keys, Enter and Escape.
function SearchInput({base,id,className,disabled=false,onBlur,onClick,onChange,onKeyDown,...props}:SearchInputProps){
 const ctx = useCombobox();
 const selectedText = !ctx.multiple && ctx.values[0]!==undefined ? (ctx.items[ctx.values[0]]?.text ?? '') : '';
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
  disabled={ctx.disabled||disabled} value={ctx.query??selectedText} className={join(base,className)}
  onChange={event=>{onChange?.(event);ctx.setQuery(event.currentTarget.value);ctx.setOpen(true);ctx.setActive(null);}}
  onClick={event=>{onClick?.(event);if(!ctx.disabled)ctx.setOpen(true);}}
  onKeyDown={handleKeyDown}
  onBlur={event=>{onBlur?.(event);const next = event.relatedTarget as Node|null;if(!ctx.rootRef.current?.contains(next))ctx.setOpen(false);}}/>;
}

export type ComboboxInputProps = ComponentPropsWithoutRef<'input'> & {
 // The chevron that opens and closes the list, placed inside the field.
 showTrigger?:boolean;
 // The button that clears the selection and the search text, placed inside the field when there is something to clear.
 showClear?:boolean;
};
const inputBase = 'dmf-react-input border-input focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base shadow-xs focus-visible:ring-3 w-full min-w-0 outline-none disabled:opacity-50';
export function ComboboxInput({showTrigger=true,showClear=false,disabled=false,className,...props}:ComboboxInputProps){
 const input = <SearchInput {...props} data-slot="combobox-input" disabled={disabled} base={inputBase} className={join(showTrigger||showClear ? 'pe-16' : undefined, className)}/>;
 if(!showTrigger&&!showClear) return input;
 return <div data-slot="input-group" className="relative flex w-full items-center">
  {input}
  <div className="absolute inset-e-1 flex items-center gap-0.5">
   {showClear&&<ComboboxClear/>}
   {showTrigger&&<ComboboxTrigger/>}
  </div>
 </div>;
}

export type ComboboxClearProps = ComponentPropsWithoutRef<'button'>;
// Clears the selection and the search text. Hidden while there is nothing to clear.
export function ComboboxClear({className,onClick,disabled:disabledProp,...props}:ComboboxClearProps){
 const ctx = useCombobox();
 const disabled = ctx.disabled || disabledProp === true;
 const empty = ctx.values.length===0 && !ctx.query;
 return <button {...props} type="button" disabled={disabled} hidden={empty} aria-label={props['aria-label'] ?? 'Clear'} data-slot="combobox-clear"
  onMouseDown={stopButtonFocusSteal}
  onClick={event=>{onClick?.(event);if(!disabled&&!event.defaultPrevented)ctx.clear();}}
  className={join(!empty&&'inline-flex','size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',className)}>
  <XIcon aria-hidden="true"/>
 </button>;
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

export type ComboboxValueProps = Omit<ComponentPropsWithoutRef<'span'>,'children'> & {
 children?:ReactNode|((value:string|string[]|undefined)=>ReactNode);
};
// Shows the chosen text anywhere inside the Combobox; in multiple mode, the texts joined by commas. A function child
// receives the chosen value instead.
export function ComboboxValue({children,className,...props}:ComboboxValueProps){
 const ctx = useCombobox();
 const text = (item:string) => ctx.items[item]?.text ?? item;
 const current = ctx.multiple ? ctx.values : ctx.values[0];
 const label = ctx.multiple ? ctx.values.map(text).join(', ') : (ctx.values[0]!==undefined ? text(ctx.values[0]) : '');
 const content = typeof children==='function' ? children(current) : (children ?? label);
 return <span {...props} data-slot="combobox-value" className={join('min-w-0 truncate',className)}>{content}</span>;
}

export type ComboboxCollectionProps = ComponentPropsWithoutRef<'div'>;
// Groups items without adding a box of its own, so the items lay out as if they were direct children.
export function ComboboxCollection({style,...props}:ComboboxCollectionProps){
 const merged:CSSProperties = {display:'contents',...style};
 return <div {...props} data-slot="combobox-collection" style={merged}/>;
}

export type ComboboxChipsProps = ComponentPropsWithoutRef<'div'>;
// The box that holds the chosen values as chips and the search input in a multiple Combobox. A click on the box,
// outside a chip's remove button, moves focus to the input.
export function ComboboxChips({className,onClick,...props}:ComboboxChipsProps){
 const ctx = useCombobox();
 return <div {...props} data-slot="combobox-chips" onClick={event=>{onClick?.(event);const target = event.target as Element;if(!event.defaultPrevented&&!ctx.disabled&&!target.closest?.('button'))ctx.inputRef.current?.focus();}}
  className={join('border-input focus-within:border-ring focus-within:ring-ring/50 flex min-h-8 flex-wrap items-center gap-1 rounded-lg border bg-transparent px-2.5 py-1 text-sm focus-within:ring-3',className)}/>;
}

export type ComboboxChipProps = Omit<ComponentPropsWithoutRef<'span'>,'children'> & {
 // The option this chip stands for. Removing the chip removes this value.
 value:string;
 showRemove?:boolean;
 children?:ReactNode;
};
export function ComboboxChip({value,showRemove=true,children,className,...props}:ComboboxChipProps){
 const ctx = useCombobox();
 return <span {...props} data-slot="combobox-chip" data-value={value} className={join('bg-muted text-foreground flex h-5 w-fit items-center justify-center gap-1 rounded-sm px-1.5 text-xs font-medium whitespace-nowrap has-disabled:pointer-events-none has-disabled:opacity-50',className)}>
  {children ?? (ctx.items[value]?.text ?? value)}
  {showRemove&&<button type="button" aria-label="Remove" data-slot="combobox-chip-remove" disabled={ctx.disabled} onMouseDown={stopButtonFocusSteal} onClick={()=>ctx.remove(value)}
   className="inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground disabled:pointer-events-none [&_svg]:size-3">
   <XIcon aria-hidden="true"/>
  </button>}
 </span>;
}

export type ComboboxChipsInputProps = ComponentPropsWithoutRef<'input'>;
// The search input inside the chips. Backspace on an empty input removes the last chip.
export function ComboboxChipsInput({onKeyDown,...props}:ComboboxChipsInputProps){
 const ctx = useCombobox();
 return <SearchInput {...props} data-slot="combobox-chip-input" base="min-w-16 flex-1 bg-transparent outline-none" onKeyDown={event=>{
  onKeyDown?.(event);
  if(event.defaultPrevented||event.key!=='Backspace'||event.currentTarget.value!=='') return;
  const last = ctx.values[ctx.values.length-1];
  if(last!==undefined){event.preventDefault();ctx.remove(last);}
 }}/>;
}

export type ComboboxContentProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxContent({className,children,...props}:ComboboxContentProps){
 const ctx = useCombobox();
 return <div {...props} data-slot="combobox-content" data-combobox-popup="" data-open={ctx.open?'':undefined} hidden={!ctx.open} className={join('bg-popover text-popover-foreground ring-foreground/10 w-full rounded-lg p-1 shadow-md ring-1',className)}>{children}</div>;
}

export type ComboboxListProps = ComponentPropsWithoutRef<'div'>;
export function ComboboxList({className,...props}:ComboboxListProps){
 const ctx = useCombobox();
 return <div {...props} role="listbox" id={ctx.listId} aria-multiselectable={ctx.multiple||undefined} data-slot="combobox-list" className={join('max-h-72 scroll-py-1 overflow-y-auto outline-none',className)}/>;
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
 const selected = ctx.isSelected(value);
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

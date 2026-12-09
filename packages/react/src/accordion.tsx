import {createContext,useContext,useId} from 'react';
import type {ComponentPropsWithoutRef,KeyboardEvent} from 'react';
import {ChevronDownIcon,ChevronUpIcon} from './icons';
import {join,useControllableState} from './shared';

type AccordionContextValue = {value:string[];toggle:(value:string)=>void;disabled:boolean;orientation:'vertical'|'horizontal';loopFocus:boolean};
const AccordionContext = createContext<AccordionContextValue|null>(null);
type AccordionItemContextValue = {value:string;open:boolean;disabled:boolean;triggerId:string;panelId:string};
const AccordionItemContext = createContext<AccordionItemContextValue|null>(null);

function useAccordion(){
 const context = useContext(AccordionContext);
 if(!context) throw new Error('Accordion parts must be rendered inside Accordion.');
 return context;
}
function useAccordionItem(){
 const context = useContext(AccordionItemContext);
 if(!context) throw new Error('AccordionTrigger and AccordionContent must be rendered inside AccordionItem.');
 return context;
}

// The value is always a list of open item values, as shadcn's Base UI accordion uses. Several items can be open only
// when multiple is set; otherwise opening one item closes the others. Any open item can be closed again.
export type AccordionProps = Omit<ComponentPropsWithoutRef<'div'>,'defaultValue'> & {
 multiple?:boolean;
 value?:string[];
 defaultValue?:string[];
 onValueChange?:(value:string[])=>void;
 disabled?:boolean;
 orientation?:'vertical'|'horizontal';
 loopFocus?:boolean;
};
export function Accordion({multiple=false,value,defaultValue,onValueChange,disabled=false,orientation='vertical',loopFocus=true,className,children,...props}:AccordionProps){
 const [open,setOpen] = useControllableState<string[]>(value,defaultValue??[],onValueChange);
 const toggle = (item:string) => {
  const isOpen = open.includes(item);
  if(isOpen) setOpen(open.filter(entry=>entry!==item));
  else setOpen(multiple ? [...open,item] : [item]);
 };
 return <AccordionContext.Provider value={{value:open,toggle,disabled,orientation,loopFocus}}>
  <div {...props} data-slot="accordion" data-orientation={orientation} data-disabled={disabled?'':undefined} className={join('flex w-full flex-col',className)}>{children}</div>
 </AccordionContext.Provider>;
}

export type AccordionItemProps = ComponentPropsWithoutRef<'div'> & {value:string;disabled?:boolean};
export function AccordionItem({value,disabled=false,className,children,...props}:AccordionItemProps){
 const accordion = useAccordion();
 const id = useId();
 const isDisabled = accordion.disabled || disabled;
 return <AccordionItemContext.Provider value={{value,open:accordion.value.includes(value),disabled:isDisabled,triggerId:`${id}-trigger`,panelId:`${id}-panel`}}>
  <div {...props} data-slot="accordion-item" data-value={value} data-open={accordion.value.includes(value)?'':undefined} data-disabled={isDisabled?'':undefined} className={join('not-last:border-b',className)}>{children}</div>
 </AccordionItemContext.Provider>;
}

const verticalKeys: Record<string,number> = {ArrowDown:1,ArrowUp:-1};
const horizontalKeys: Record<string,number> = {ArrowRight:1,ArrowLeft:-1};
export type AccordionTriggerProps = ComponentPropsWithoutRef<'button'>;
export function AccordionTrigger({className,children,onClick,onKeyDown,...props}:AccordionTriggerProps){
 const accordion = useAccordion();
 const item = useAccordionItem();
 const handleKeyDown = (event:KeyboardEvent<HTMLButtonElement>) => {
  onKeyDown?.(event);
  if(event.defaultPrevented) return;
  const step:number|undefined = (accordion.orientation==='horizontal'?horizontalKeys:verticalKeys as Record<string,number>)[event.key];
  if(step===undefined && event.key!=='Home' && event.key!=='End') return;
  const root = event.currentTarget.closest<HTMLElement>('[data-slot=accordion]');
  if(!root) return;
  // Only this accordion's own triggers take part, so nested accordions keep their own order.
  const triggers = [...root.querySelectorAll<HTMLButtonElement>('[data-slot=accordion-trigger]')]
   .filter(trigger=>trigger.closest('[data-slot=accordion]')===root && !trigger.disabled);
  if(!triggers.length) return;
  const index = triggers.indexOf(event.currentTarget);
  let next: HTMLButtonElement | undefined;
  if(event.key==='Home') next = triggers[0];
  else if(event.key==='End') next = triggers.at(-1);
  else {
   const target = index + (step as number);
   next = accordion.loopFocus ? triggers[(target+triggers.length)%triggers.length] : triggers[target];
  }
  if(next){event.preventDefault();next.focus();}
 };
 return <button {...props} type={props.type??'button'} id={item.triggerId} aria-expanded={item.open} aria-controls={item.panelId} disabled={item.disabled} data-slot="accordion-trigger" data-open={item.open?'':undefined}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented&&!item.disabled)accordion.toggle(item.value);}}
  onKeyDown={handleKeyDown}
  className={join('focus-visible:ring-ring/50 focus-visible:border-ring focus-visible:after:border-ring **:data-[slot=accordion-trigger-icon]:text-muted-foreground rounded-md py-4 text-start text-sm font-medium hover:underline focus-visible:ring-3 **:data-[slot=accordion-trigger-icon]:ms-auto **:data-[slot=accordion-trigger-icon]:size-4 group/accordion-trigger relative flex w-full flex-1 items-start justify-between border border-transparent bg-transparent transition-all outline-none disabled:pointer-events-none disabled:opacity-50',className)}>
  {children}
  <ChevronDownIcon data-slot="accordion-trigger-icon" className="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden"/>
  <ChevronUpIcon data-slot="accordion-trigger-icon" className="pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline"/>
 </button>;
}

export type AccordionContentProps = ComponentPropsWithoutRef<'div'>;
export function AccordionContent({className,children,...props}:AccordionContentProps){
 const item = useAccordionItem();
 return <div {...props} id={item.panelId} role="region" aria-labelledby={item.triggerId} hidden={!item.open} data-slot="accordion-content" data-open={item.open?'':undefined} className="data-open:animate-accordion-down data-closed:animate-accordion-up text-sm overflow-hidden">
  <div data-slot="accordion-content-inner" className={join('pt-0 pb-4 [&_a]:hover:text-foreground [&_a]:underline [&_a]:underline-offset-3 [&_p:not(:last-child)]:mb-4',className)}>{children}</div>
 </div>;
}

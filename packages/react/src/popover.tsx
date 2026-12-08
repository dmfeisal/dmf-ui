import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import type {ComponentPropsWithRef,ReactNode} from 'react';
import {assertPlacement,placementStyle} from './placement';
import type {Align,Side} from './placement';

const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

export type PopoverSide = Side;
export type PopoverAlign = Align;

type PopoverContextValue = {
 base:string;
 open:boolean;
 setOpen:(open:boolean)=>void;
 closeOnEscape:boolean;
 closeOnClickOutside:boolean;
 rootRef:{current:HTMLDivElement|null};
 triggerRef:{current:HTMLButtonElement|null};
 hasTitle:boolean;
 setHasTitle:(value:boolean)=>void;
 hasDescription:boolean;
 setHasDescription:(value:boolean)=>void;
};

const PopoverContext = createContext<PopoverContextValue|null>(null);

function usePopover(){
 const context = useContext(PopoverContext);
 if(!context) throw new Error('Popover parts must be rendered inside Popover.');
 return context;
}

const focusableSelector = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

export type PopoverProps = {
 open?:boolean;
 defaultOpen?:boolean;
 onOpenChange?:(open:boolean)=>void;
 closeOnEscape?:boolean;
 closeOnClickOutside?:boolean;
 className?:string;
 children?:ReactNode;
};

/**
 * Non-modal popover. The content renders in place, positioned against the trigger, and stays in the page's
 * tab order. Escape returns focus to the trigger and closes; a pointer press outside the popover closes it, and so
 * does focus moving to an element outside it. Both can be turned off. Controlled with open and onOpenChange, or
 * uncontrolled with defaultOpen.
 */
export function Popover({open,defaultOpen=false,onOpenChange,closeOnEscape=true,closeOnClickOutside=true,className,children}:PopoverProps){
 const base = useId();
 const controlled = open !== undefined;
 const [internal,setInternal] = useState(defaultOpen);
 const current = controlled ? open : internal;
 const [hasTitle,setHasTitle] = useState(false);
 const [hasDescription,setHasDescription] = useState(false);
 const rootRef = useRef<HTMLDivElement|null>(null);
 const triggerRef = useRef<HTMLButtonElement|null>(null);
 const setOpen = (next:boolean)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onOpenChange?.(next);
 };

 useEffect(()=>{
  if(!current || !closeOnClickOutside) return;
  const onPointerDown = (event:PointerEvent)=>{
   const root = rootRef.current;
   if(root && !root.contains(event.target as Node)) setOpen(false);
  };
  document.addEventListener('pointerdown',onPointerDown);
  return ()=>document.removeEventListener('pointerdown',onPointerDown);
 });

 return <PopoverContext.Provider value={{base,open:current,setOpen,closeOnEscape,closeOnClickOutside,rootRef,triggerRef,hasTitle,setHasTitle,hasDescription,setHasDescription}}>
  <div ref={rootRef} data-slot="popover" data-state={current ? 'open' : 'closed'} className={join('relative inline-block',className)}
   onKeyDown={event=>{
    if(event.key!=='Escape' || !current || !closeOnEscape || event.defaultPrevented) return;
    event.preventDefault();
    setOpen(false);
    triggerRef.current?.focus();
   }}
   onBlur={event=>{
    // Focus that moves to an element outside the popover closes it; focus leaving to nothing (for example
    // when the window loses focus) does not.
    const next = event.relatedTarget as Node|null;
    if(current && closeOnClickOutside && next && rootRef.current && !rootRef.current.contains(next)) setOpen(false);
   }}>
   {children}
  </div>
 </PopoverContext.Provider>;
}

export type PopoverTriggerProps = Omit<ComponentPropsWithRef<'button'>,'type'>;

export function PopoverTrigger({onClick,className,children,ref,...props}:PopoverTriggerProps){
 const popover = usePopover();
 const setRef = (node:HTMLButtonElement|null)=>{
  popover.triggerRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLButtonElement|null}).current = node;
 };
 return <button {...props} ref={setRef} type="button" aria-haspopup="dialog" aria-expanded={popover.open} aria-controls={popover.open ? `${popover.base}-content` : undefined} data-slot="popover-trigger" data-state={popover.open ? 'open' : 'closed'}
  className={className}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)popover.setOpen(!popover.open);}}>
  {children}
 </button>;
}

export type PopoverContentProps = ComponentPropsWithRef<'div'> & {
 side?:PopoverSide;
 align?:PopoverAlign;
 sideOffset?:number;
 alignOffset?:number;
};

export function PopoverContent({side='bottom',align='center',sideOffset=4,alignOffset=0,className,style,children,ref,...props}:PopoverContentProps){
 const popover = usePopover();
 assertPlacement(side,align);
 const nodeRef = useRef<HTMLDivElement|null>(null);
 const setRef = (node:HTMLDivElement|null)=>{
  nodeRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDivElement|null}).current = node;
 };

 // Focus moves into the popover when it opens: its first focusable element, or the popover itself.
 useEffect(()=>{
  if(!popover.open) return;
  const node = nodeRef.current;
  if(!node) return;
  const first = node.querySelector<HTMLElement>(focusableSelector);
  (first ?? node).focus();
 },[popover.open]);

 const placement = placementStyle(side,align,sideOffset,alignOffset);

 return <div {...props} ref={setRef} id={`${popover.base}-content`} role="dialog" tabIndex={-1} hidden={!popover.open}
  aria-labelledby={popover.hasTitle ? `${popover.base}-title` : undefined}
  aria-describedby={popover.hasDescription ? `${popover.base}-description` : undefined}
  data-slot="popover-content" data-side={side} data-align={align} data-state={popover.open ? 'open' : 'closed'}
  style={{...placement,...style}}
  className={join('absolute z-50 w-72 rounded-md border bg-popover p-4 text-sm text-popover-foreground shadow-md outline-none',className)}>
  {children}
 </div>;
}

export type PopoverHeaderProps = ComponentPropsWithRef<'div'>;
export function PopoverHeader({className,...props}:PopoverHeaderProps){
 return <div {...props} data-slot="popover-header" className={join('flex flex-col gap-1',className)} />;
}

export type PopoverTitleProps = ComponentPropsWithRef<'h2'>;
export function PopoverTitle({className,children,...props}:PopoverTitleProps){
 const popover = usePopover();
 useEffect(()=>{popover.setHasTitle(true);return ()=>popover.setHasTitle(false);},[popover.setHasTitle]);
 return <h2 {...props} id={`${popover.base}-title`} data-slot="popover-title" className={join('font-medium leading-none',className)}>{children}</h2>;
}

export type PopoverDescriptionProps = ComponentPropsWithRef<'p'>;
export function PopoverDescription({className,children,...props}:PopoverDescriptionProps){
 const popover = usePopover();
 useEffect(()=>{popover.setHasDescription(true);return ()=>popover.setHasDescription(false);},[popover.setHasDescription]);
 return <p {...props} id={`${popover.base}-description`} data-slot="popover-description" className={join('text-muted-foreground',className)}>{children}</p>;
}

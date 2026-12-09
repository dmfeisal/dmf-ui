import {createContext,useContext,useEffect,useId,useRef} from 'react';
import type {ComponentPropsWithoutRef,KeyboardEvent,ReactNode,RefObject} from 'react';
import {XIcon} from './icons';
import {focusables,join,useControllableState} from './shared';

type SheetContextValue = {open:boolean;setOpen:(open:boolean)=>void;titleId:string;descriptionId:string;contentId:string;triggerRef:RefObject<HTMLButtonElement|null>};
const SheetContext = createContext<SheetContextValue|null>(null);
function useSheet(){
 const context = useContext(SheetContext);
 if(!context) throw new Error('Sheet parts must be rendered inside Sheet.');
 return context;
}

export type SheetProps = {open?:boolean;defaultOpen?:boolean;onOpenChange?:(open:boolean)=>void;children?:ReactNode};
export function Sheet({open,defaultOpen=false,onOpenChange,children}:SheetProps){
 const [isOpen,setOpen] = useControllableState<boolean>(open,defaultOpen,onOpenChange);
 const triggerRef = useRef<HTMLButtonElement|null>(null);
 const id = useId();
 return <SheetContext.Provider value={{open:isOpen,setOpen,titleId:`${id}-title`,descriptionId:`${id}-description`,contentId:`${id}-content`,triggerRef}}>{children}</SheetContext.Provider>;
}

export type SheetTriggerProps = ComponentPropsWithoutRef<'button'>;
export function SheetTrigger({onClick,className,...props}:SheetTriggerProps){
 const {open,setOpen,contentId,triggerRef} = useSheet();
 return <button {...props} ref={triggerRef} type={props.type??'button'} aria-haspopup="dialog" aria-expanded={open} aria-controls={contentId} data-slot="sheet-trigger" className={className}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)setOpen(true);}}/>;
}

export type SheetCloseProps = ComponentPropsWithoutRef<'button'>;
export function SheetClose({onClick,...props}:SheetCloseProps){
 const {setOpen} = useSheet();
 return <button {...props} type={props.type??'button'} data-slot="sheet-close" onClick={event=>{onClick?.(event);if(!event.defaultPrevented)setOpen(false);}}/>;
}

export type SheetContentProps = ComponentPropsWithoutRef<'div'> & {side?:'top'|'right'|'bottom'|'left'|'inline-start'|'inline-end';showCloseButton?:boolean};
// A modal panel: Escape and the overlay close it, Tab stays inside it, focus moves in on open and returns to the
// trigger on close. The panel renders in place rather than in a portal, and the page behind it is not made inert.
export function SheetContent({side='inline-end',showCloseButton=true,className,children,onKeyDown,style,...props}:SheetContentProps){
 const {open,setOpen,titleId,descriptionId,contentId,triggerRef} = useSheet();
 const panelRef = useRef<HTMLDivElement|null>(null);
 const wasOpen = useRef(false);
 const dataSide = side==='left'?'inline-start':side==='right'?'inline-end':side;
 useEffect(()=>{
  const panel = panelRef.current;
  if(open){
   wasOpen.current = true;
   if(!panel) return;
   const first = focusables(panel)[0];
   (first ?? panel).focus();
  } else if(wasOpen.current){
   wasOpen.current = false;
   const active = document.activeElement;
   if(triggerRef.current && (!active || active===document.body || panel?.contains(active))) triggerRef.current.focus();
  }
 },[open,triggerRef]);
 const handleKeyDown = (event:KeyboardEvent<HTMLDivElement>) => {
  onKeyDown?.(event);
  if(event.defaultPrevented || !panelRef.current) return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);return;}
  if(event.key!=='Tab') return;
  const items = focusables(panelRef.current);
  if(!items.length){event.preventDefault();return;}
  const first = items[0], last = items.at(-1)!;
  const active = document.activeElement;
  if(event.shiftKey && (active===first || active===panelRef.current)){event.preventDefault();last.focus();}
  else if(!event.shiftKey && active===last){event.preventDefault();first.focus();}
 };
 return <>
  <div data-slot="sheet-overlay" hidden={!open} onClick={()=>setOpen(false)} className="fixed inset-0 z-50 bg-black/50 supports-backdrop-filter:backdrop-blur-xs"/>
  <div {...props} ref={panelRef} id={contentId} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} tabIndex={-1} hidden={!open} data-slot="sheet-content" data-side={dataSide} data-open={open?'':undefined} onKeyDown={handleKeyDown}
   style={{zIndex:51,...style}} className={join('dmf-sheet-content',className)}>
   {children}
   {showCloseButton&&<SheetClose className="dmf-sheet-dismiss inline-flex size-8 items-center justify-center rounded-lg hover:bg-muted" aria-label="Close panel"><XIcon size={18}/></SheetClose>}
  </div>
 </>;
}

export type SheetHeaderProps = ComponentPropsWithoutRef<'div'>;
export function SheetHeader({className,...props}:SheetHeaderProps){return <div {...props} data-slot="sheet-header" className={join('flex flex-col gap-2 text-center sm:text-start',className)}/>;}
export type SheetFooterProps = ComponentPropsWithoutRef<'div'>;
export function SheetFooter({className,...props}:SheetFooterProps){return <div {...props} data-slot="sheet-footer" className={join('mt-auto flex flex-col gap-2',className)}/>;}
export type SheetTitleProps = ComponentPropsWithoutRef<'h2'>;
export function SheetTitle({className,...props}:SheetTitleProps){
 const {titleId} = useSheet();
 return <h2 id={titleId} {...props} data-slot="sheet-title" className={join('text-foreground font-heading text-base font-medium',className)}/>;
}
export type SheetDescriptionProps = ComponentPropsWithoutRef<'p'>;
export function SheetDescription({className,...props}:SheetDescriptionProps){
 const {descriptionId} = useSheet();
 return <p id={descriptionId} {...props} data-slot="sheet-description" className={join('text-muted-foreground text-sm',className)}/>;
}

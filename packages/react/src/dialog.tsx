import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import type {ComponentPropsWithRef,KeyboardEvent as ReactKeyboardEvent,ReactNode} from 'react';
import {buttonVariants} from '@dmf-ui/core/button/variants';

const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

type DialogContextValue = {
 base:string;
 open:boolean;
 setOpen:(open:boolean)=>void;
 closeOnEscape:boolean;
 closeOnBackdropClick:boolean;
 hasTitle:boolean;
 setHasTitle:(value:boolean)=>void;
 hasDescription:boolean;
 setHasDescription:(value:boolean)=>void;
};

const DialogContext = createContext<DialogContextValue|null>(null);

function useDialog(){
 const context = useContext(DialogContext);
 if(!context) throw new Error('Dialog parts must be rendered inside Dialog.');
 return context;
}

const focusableSelector = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';
const focusables = (root:HTMLElement)=>Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter(element=>!element.hidden);

export type DialogProps = {
 open?:boolean;
 defaultOpen?:boolean;
 onOpenChange?:(open:boolean)=>void;
 closeOnEscape?:boolean;
 closeOnBackdropClick?:boolean;
 children?:ReactNode;
};

/**
 * Modal dialog on the native dialog element. Showing it uses showModal() where available, which makes the rest
 * of the page inert and places the dialog in the top layer. Focus starts inside the dialog, Tab and Shift+Tab
 * stay inside it, and focus returns to the element that was focused before it opened. Controlled with open and
 * onOpenChange, or uncontrolled with defaultOpen. Escape and a click on the backdrop call onOpenChange(false) and
 * are on by default. Browsers without showModal() get the open attribute and no inert page; the tab trap still applies.
 */
export function Dialog({open,defaultOpen=false,onOpenChange,closeOnEscape=true,closeOnBackdropClick=true,children}:DialogProps){
 const base = useId();
 const controlled = open !== undefined;
 const [internal,setInternal] = useState(defaultOpen);
 const current = controlled ? open : internal;
 const [hasTitle,setHasTitle] = useState(false);
 const [hasDescription,setHasDescription] = useState(false);
 const setOpen = (next:boolean)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onOpenChange?.(next);
 };
 return <DialogContext.Provider value={{base,open:current,setOpen,closeOnEscape,closeOnBackdropClick,hasTitle,setHasTitle,hasDescription,setHasDescription}}>
  {children}
 </DialogContext.Provider>;
}

export type DialogTriggerProps = Omit<ComponentPropsWithRef<'button'>,'type'> ;

export function DialogTrigger({onClick,className,children,...props}:DialogTriggerProps){
 const dialog = useDialog();
 return <button {...props} type="button" aria-haspopup="dialog" aria-expanded={dialog.open} aria-controls={dialog.open ? `${dialog.base}-content` : undefined} data-slot="dialog-trigger" data-state={dialog.open ? 'open' : 'closed'}
  className={className}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)dialog.setOpen(true);}}>
  {children}
 </button>;
}

export type DialogCloseProps = Omit<ComponentPropsWithRef<'button'>,'type'>;

export function DialogClose({onClick,className,children,...props}:DialogCloseProps){
 const dialog = useDialog();
 return <button {...props} type="button" data-slot="dialog-close" className={className}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)dialog.setOpen(false);}}>
  {children}
 </button>;
}

export type DialogContentProps = ComponentPropsWithRef<'dialog'> & {showCloseButton?:boolean};

export function DialogContent({showCloseButton=true,className,children,ref,onCancel,onClose,onKeyDown,onClick,...props}:DialogContentProps){
 const dialog = useDialog();
 const nodeRef = useRef<HTMLDialogElement|null>(null);
 const returnFocusRef = useRef<HTMLElement|null>(null);
 const setRef = (node:HTMLDialogElement|null)=>{
  nodeRef.current = node;
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDialogElement|null}).current = node;
 };

 useEffect(()=>{
  const node = nodeRef.current;
  if(!node) return;
  if(dialog.open){
   returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
   if(typeof node.showModal==='function'){ if(!node.open) node.showModal(); }
   else node.setAttribute('open','');
   const autofocus = node.querySelector<HTMLElement>('[autofocus]');
   (autofocus ?? focusables(node)[0] ?? node).focus();
   return;
  }
  if(node.open){
   if(typeof node.close==='function') node.close();
   else node.removeAttribute('open');
  }
  const back = returnFocusRef.current;
  returnFocusRef.current = null;
  if(back?.isConnected) back.focus();
 },[dialog.open]);

 const trapTab = (event:ReactKeyboardEvent<HTMLDialogElement>)=>{
  if(event.key!=='Tab') return;
  const node = event.currentTarget;
  const items = focusables(node);
  if(items.length===0){event.preventDefault();node.focus();return;}
  const first = items[0];
  const last = items[items.length-1];
  const active = document.activeElement;
  if(event.shiftKey && (active===first || active===node)){event.preventDefault();last.focus();}
  else if(!event.shiftKey && active===last){event.preventDefault();first.focus();}
 };

 return <dialog {...props} ref={setRef} id={`${dialog.base}-content`} tabIndex={-1}
  aria-labelledby={dialog.hasTitle ? `${dialog.base}-title` : undefined}
  aria-describedby={dialog.hasDescription ? `${dialog.base}-description` : undefined}
  data-slot="dialog-content" data-state={dialog.open ? 'open' : 'closed'}
  className={join('fixed inset-0 m-auto h-fit max-h-[calc(100%-2rem)] w-full max-w-[calc(100%-2rem)] gap-6 overflow-y-auto rounded-xl bg-background p-6 text-sm text-foreground shadow-lg ring-1 ring-foreground/10 outline-none backdrop:bg-black/50 open:grid sm:max-w-sm',className)}
  onCancel={event=>{
   onCancel?.(event);
   // The native Escape handling is replaced so the host decides; a close without onOpenChange cannot happen.
   event.preventDefault();
   if(dialog.closeOnEscape) dialog.setOpen(false);
  }}
  onClose={event=>{
   onClose?.(event);
   if(dialog.open) dialog.setOpen(false);
  }}
  onKeyDown={event=>{
   onKeyDown?.(event);
   if(!event.defaultPrevented) trapTab(event);
  }}
  onClick={event=>{
   onClick?.(event);
   if(event.defaultPrevented || event.target!==event.currentTarget || !dialog.closeOnBackdropClick) return;
   // A click on the dialog element itself lands on the backdrop when the click is outside its box.
   const box = event.currentTarget.getBoundingClientRect();
   const outside = event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom;
   if(outside) dialog.setOpen(false);
  }}>
  {children}
  {showCloseButton && <DialogClose className={join('absolute top-4 right-4 inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring')}>
   <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
   <span className="sr-only">Close</span>
  </DialogClose>}
 </dialog>;
}

export type DialogHeaderProps = ComponentPropsWithRef<'div'>;
export function DialogHeader({className,...props}:DialogHeaderProps){
 return <div {...props} data-slot="dialog-header" className={join('flex flex-col gap-2 text-center sm:text-left',className)} />;
}

export type DialogFooterProps = ComponentPropsWithRef<'div'> & {showCloseButton?:boolean};
export function DialogFooter({showCloseButton=false,className,children,...props}:DialogFooterProps){
 const dialog = useDialog();
 return <div {...props} data-slot="dialog-footer" className={join('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',className)}>
  {children}
  {showCloseButton && <button type="button" data-slot="dialog-close" className={buttonVariants({variant:'outline'})} onClick={()=>dialog.setOpen(false)}>Close</button>}
 </div>;
}

export type DialogTitleProps = ComponentPropsWithRef<'h2'>;
export function DialogTitle({className,children,...props}:DialogTitleProps){
 const dialog = useDialog();
 useEffect(()=>{dialog.setHasTitle(true);return ()=>dialog.setHasTitle(false);},[dialog.setHasTitle]);
 return <h2 {...props} id={`${dialog.base}-title`} data-slot="dialog-title" className={join('text-base leading-none font-medium',className)}>{children}</h2>;
}

export type DialogDescriptionProps = ComponentPropsWithRef<'p'>;
export function DialogDescription({className,children,...props}:DialogDescriptionProps){
 const dialog = useDialog();
 useEffect(()=>{dialog.setHasDescription(true);return ()=>dialog.setHasDescription(false);},[dialog.setHasDescription]);
 return <p {...props} id={`${dialog.base}-description`} data-slot="dialog-description" className={join('text-sm text-muted-foreground',className)}>{children}</p>;
}

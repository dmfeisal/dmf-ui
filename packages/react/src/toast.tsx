import {createContext,useContext,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import type {ComponentPropsWithRef,ReactNode} from 'react';

const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

export type ToastType = 'default'|'success'|'info'|'warning'|'error';

export type ToastActionData = {label:string;onClick?:()=>void};

export type ToastData = {
 id:string;
 type?:ToastType;
 title?:ReactNode;
 description?:ReactNode;
 /** Milliseconds before the toast closes itself. Zero keeps it until it is closed. Defaults to 5000. */
 duration?:number;
 action?:ToastActionData;
};

export type ToastInput = Omit<ToastData,'id'>;

export type ToastManager = {
 add:(input:ToastInput)=>string;
 close:(id:string)=>void;
 subscribe:(listener:()=>void)=>()=>void;
 getSnapshot:()=>ToastData[];
};

let managerSequence = 0;

/** A store of open toasts. Each manager numbers its toasts apart from the others. */
export function createToastManager():ToastManager{
 const managerId = ++managerSequence;
 let toasts:ToastData[] = [];
 let count = 0;
 const listeners = new Set<()=>void>();
 const emit = ()=>{ listeners.forEach(listener=>listener()); };
 return {
  add(input){
   count += 1;
   const id = `dmf-toast-${managerId}-${count}`;
   toasts = [...toasts,{...input,id}];
   emit();
   return id;
  },
  close(id){
   if(!toasts.some(toastItem=>toastItem.id===id)) return;
   toasts = toasts.filter(toastItem=>toastItem.id!==id);
   emit();
  },
  subscribe(listener){
   listeners.add(listener);
   return ()=>{listeners.delete(listener);};
  },
  getSnapshot(){ return toasts; },
 };
}

/** The default manager, used by Toaster and useToastManager when no ToastProvider is given. */
export const toast:ToastManager = createToastManager();

const ToastManagerContext = createContext<ToastManager>(toast);

export type ToastProviderProps = {toastManager?:ToastManager;children?:ReactNode};

/** Supplies a toast manager to the Toaster and useToastManager inside it. Renders no element. */
export function ToastProvider({toastManager=toast,children}:ToastProviderProps){
 return <ToastManagerContext.Provider value={toastManager}>{children}</ToastManagerContext.Provider>;
}

/** The open toasts and the functions that add and close them. */
export function useToastManager(){
 const manager = useContext(ToastManagerContext);
 const toasts = useSyncExternalStore(manager.subscribe,manager.getSnapshot,manager.getSnapshot);
 return {toasts,add:manager.add,close:manager.close};
}

type ToastItemContextValue = {toast:ToastData;close:()=>void};
const ToastItemContext = createContext<ToastItemContextValue|null>(null);

function useToastItem(){
 const context = useContext(ToastItemContext);
 if(!context) throw new Error('Toast parts must be rendered inside Toast.');
 return context;
}

export type ToastPortalProps = {children?:ReactNode};
/** Renders its children in place. Toasts sit in the page's DOM, so there is no portal. */
export function ToastPortal({children}:ToastPortalProps){
 return <>{children}</>;
}

export type ToastViewportProps = ComponentPropsWithRef<'section'>;
/** A labelled region that holds the toasts. Put it where the notifications should appear. */
export function ToastViewport({className,children,...props}:ToastViewportProps){
 return <section aria-label="Notifications" {...props} data-slot="toast-viewport" className={join('pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2',className)}>
  {children}
 </section>;
}

export type ToastProps = ComponentPropsWithRef<'div'> & {toast:ToastData};

/**
 * One toast. A toast with type error is announced as an alert; the others as status. It closes itself after its
 * duration (5 seconds by default; zero keeps it open). Hovering it or focusing inside it pauses the timer, and the
 * time left is kept for when it resumes.
 */
export function Toast({toast:item,className,children,...props}:ToastProps){
 const manager = useContext(ToastManagerContext);
 const close = ()=>manager.close(item.id);
 const duration = item.duration ?? 5000;
 if(!Number.isFinite(duration) || duration<0) throw Error('Toast needs a duration of zero or more.');
 const [paused,setPaused] = useState(false);
 const remaining = useRef(duration);
 const startedAt = useRef(0);

 useEffect(()=>{
  if(duration===0 || paused) return;
  startedAt.current = Date.now();
  const timer = setTimeout(()=>manager.close(item.id), remaining.current);
  return ()=>{
   clearTimeout(timer);
   remaining.current = Math.max(0, remaining.current - (Date.now()-startedAt.current));
  };
 },[paused,duration,item.id,manager]);

 const type = item.type ?? 'default';
 return <ToastItemContext.Provider value={{toast:item,close}}>
  <div {...props} role={type==='error' ? 'alert' : 'status'} data-slot="toast" data-type={type}
   className={join('pointer-events-auto relative w-full rounded-md border bg-popover text-popover-foreground shadow-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',className)}
   onPointerEnter={event=>{props.onPointerEnter?.(event);setPaused(true);}}
   onPointerLeave={event=>{props.onPointerLeave?.(event);setPaused(false);}}
   onFocus={event=>{props.onFocus?.(event);setPaused(true);}}
   onBlur={event=>{
    props.onBlur?.(event);
    const next = event.relatedTarget as Node|null;
    if(!next || !event.currentTarget.contains(next)) setPaused(false);
   }}>
   {children}
  </div>
 </ToastItemContext.Provider>;
}

export type ToastContentProps = ComponentPropsWithRef<'div'>;
export function ToastContent({className,...props}:ToastContentProps){
 return <div {...props} data-slot="toast-content" className={join('flex items-start gap-3 p-4',className)} />;
}

export type ToastTitleProps = ComponentPropsWithRef<'div'>;
export function ToastTitle({className,children,...props}:ToastTitleProps){
 const {toast:item} = useToastItem();
 const content = children ?? item.title;
 if(content===undefined || content===null || content===false) return null;
 return <div {...props} data-slot="toast-title" className={join('text-sm font-medium',className)}>{content}</div>;
}

export type ToastDescriptionProps = ComponentPropsWithRef<'div'>;
export function ToastDescription({className,children,...props}:ToastDescriptionProps){
 const {toast:item} = useToastItem();
 const content = children ?? item.description;
 if(content===undefined || content===null || content===false) return null;
 return <div {...props} data-slot="toast-description" className={join('text-sm text-muted-foreground',className)}>{content}</div>;
}

export type ToastActionProps = Omit<ComponentPropsWithRef<'button'>,'type'>;
/** The toast's action button. It runs the action's onClick and then closes the toast. */
export function ToastAction({className,onClick,children,...props}:ToastActionProps){
 const {toast:item,close} = useToastItem();
 if(!item.action && children===undefined) return null;
 return <button {...props} type="button" data-slot="toast-action" className={join('inline-flex h-8 shrink-0 items-center justify-center rounded-md border px-3 text-xs font-medium',className)}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented){item.action?.onClick?.();close();}}}>
  {children ?? item.action?.label}
 </button>;
}

export type ToastCloseProps = Omit<ComponentPropsWithRef<'button'>,'type'>;
export function ToastClose({className,onClick,children,...props}:ToastCloseProps){
 const {close} = useToastItem();
 return <button {...props} type="button" aria-label={children ? undefined : 'Close'} data-slot="toast-close" className={join('inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring',className)}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented)close();}}>
  {children ?? <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>}
 </button>;
}

export type ToastIconProps = {type?:ToastType} & ComponentPropsWithRef<'span'>;
/** A glyph for the toast type. It is decorative: the type is not announced by it. */
export function ToastIcon({type,className,...props}:ToastIconProps){
 const {toast:item} = useToastItem();
 const kind = type ?? item.type ?? 'default';
 const glyph = {default:null,success:'✓',info:'i',warning:'!',error:'✕'}[kind] ?? null;
 return <span {...props} aria-hidden="true" data-slot="toast-icon" data-type={kind} className={join('flex size-4 shrink-0 items-center justify-center text-xs font-semibold',className)}>{glyph}</span>;
}

export type ToasterProps = {toastManager?:ToastManager;children?:ReactNode};

/** The usual setup: a provider, a viewport, and every open toast in it. Render it once per page. */
export function Toaster({toastManager=toast,children}:ToasterProps){
 return <ToastProvider toastManager={toastManager}>
  {children}
  <ToastPortal>
   <ToastViewport>
    <ToastList />
   </ToastViewport>
  </ToastPortal>
 </ToastProvider>;
}

function ToastList(){
 const {toasts} = useToastManager();
 return <>{toasts.map(item=>(
  <Toast key={item.id} toast={item} className="pointer-events-auto">
   <ToastContent>
    <ToastIcon />
    <div className="flex min-w-0 flex-1 flex-col gap-1">
     <ToastTitle />
     <ToastDescription />
    </div>
    <ToastAction />
    <ToastClose />
   </ToastContent>
  </Toast>
 ))}</>;
}

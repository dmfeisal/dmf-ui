import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import type {ComponentPropsWithRef,ReactNode} from 'react';
import {assertPlacement,placementStyle} from './placement';
import type {Align,Side} from './placement';

const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

export type TooltipSide = Side;
export type TooltipAlign = Align;

type TooltipContextValue = {
 base:string;
 open:boolean;
 openTooltip:()=>void;
 openNow:()=>void;
 closeTooltip:()=>void;
 delay:number;
 rootRef:{current:HTMLDivElement|null};
};

const TooltipContext = createContext<TooltipContextValue|null>(null);

function useTooltip(){
 const context = useContext(TooltipContext);
 if(!context) throw new Error('Tooltip parts must be rendered inside Tooltip.');
 return context;
}

export type TooltipProviderProps = {delay?:number;children?:ReactNode};

/** Sets the open delay for the tooltips inside it. A Tooltip's own delayDuration overrides it. */
export const TooltipDelayContext = createContext<number>(0);
export function TooltipProvider({delay=0,children}:TooltipProviderProps){
 if(!Number.isFinite(delay) || delay<0) throw Error('TooltipProvider needs a delay of zero or more.');
 return <TooltipDelayContext.Provider value={delay}>{children}</TooltipDelayContext.Provider>;
}

export type TooltipProps = {
 open?:boolean;
 defaultOpen?:boolean;
 onOpenChange?:(open:boolean)=>void;
 delay?:number;
 className?:string;
 children?:ReactNode;
};

/**
 * Tooltip shown on hover after a delay, and on keyboard focus straight away. It closes when the pointer leaves,
 * when focus leaves, and on Escape. Its content is always mounted and hidden while closed, so the trigger's
 * aria-describedby always resolves. Controlled with open and onOpenChange, or uncontrolled with defaultOpen.
 */
export function Tooltip({open,defaultOpen=false,onOpenChange,delay:ownDelay,className,children}:TooltipProps){
 const base = useId();
 const providerDelay = useContext(TooltipDelayContext);
 const delay = ownDelay ?? providerDelay;
 if(!Number.isFinite(delay) || delay<0) throw Error('Tooltip needs a delay of zero or more.');
 const controlled = open !== undefined;
 const [internal,setInternal] = useState(defaultOpen);
 const current = controlled ? open : internal;
 const rootRef = useRef<HTMLDivElement|null>(null);
 const timer = useRef<ReturnType<typeof setTimeout>|null>(null);
 const setOpen = (next:boolean)=>{
  if(next===current) return;
  if(!controlled) setInternal(next);
  onOpenChange?.(next);
 };
 const cancelTimer = ()=>{ if(timer.current!==null){clearTimeout(timer.current);timer.current=null;} };
 useEffect(()=>cancelTimer,[]);

 const openTooltip = ()=>{
  cancelTimer();
  if(delay===0) setOpen(true);
  else timer.current = setTimeout(()=>{timer.current=null;setOpen(true);},delay);
 };
 const openNow = ()=>{ cancelTimer(); setOpen(true); };
 const closeTooltip = ()=>{ cancelTimer(); setOpen(false); };

 return <TooltipContext.Provider value={{base,open:current,openTooltip,openNow,closeTooltip,delay,rootRef}}>
  <div ref={rootRef} data-slot="tooltip" data-state={current ? 'open' : 'closed'} className={join('relative inline-block',className)}
   onKeyDown={event=>{
    if(event.key==='Escape' && current && !event.defaultPrevented){event.preventDefault();closeTooltip();}
   }}>
   {children}
  </div>
 </TooltipContext.Provider>;
}

export type TooltipTriggerProps = Omit<ComponentPropsWithRef<'button'>,'type'>;

export function TooltipTrigger({onPointerEnter,onPointerLeave,onFocus,onBlur,className,children,...props}:TooltipTriggerProps){
 const tooltip = useTooltip();
 return <button {...props} type="button" aria-describedby={tooltip.open ? `${tooltip.base}-content` : undefined} data-slot="tooltip-trigger" data-state={tooltip.open ? 'open' : 'closed'}
  className={className}
  onPointerEnter={event=>{onPointerEnter?.(event);if(!event.defaultPrevented && event.pointerType!=='touch')tooltip.openTooltip();}}
  onPointerLeave={event=>{onPointerLeave?.(event);if(!event.defaultPrevented)tooltip.closeTooltip();}}
  onFocus={event=>{onFocus?.(event);if(!event.defaultPrevented)tooltip.openNow();}}
  onBlur={event=>{onBlur?.(event);if(!event.defaultPrevented)tooltip.closeTooltip();}}>
  {children}
 </button>;
}

export type TooltipContentProps = ComponentPropsWithRef<'div'> & {
 side?:TooltipSide;
 align?:TooltipAlign;
 sideOffset?:number;
 alignOffset?:number;
};

export function TooltipContent({side='top',align='center',sideOffset=4,alignOffset=0,className,style,children,ref,...props}:TooltipContentProps){
 const tooltip = useTooltip();
 assertPlacement(side,align);
 const setRef = (node:HTMLDivElement|null)=>{
  if(typeof ref==='function') ref(node);
  else if(ref) (ref as {current:HTMLDivElement|null}).current = node;
 };
 const placement = placementStyle(side,align,sideOffset,alignOffset);
 return <div {...props} ref={setRef} id={`${tooltip.base}-content`} role="tooltip" hidden={!tooltip.open}
  data-slot="tooltip-content" data-side={side} data-align={align} data-state={tooltip.open ? 'open' : 'closed'}
  style={{...placement,...style}}
  className={join('absolute z-50 w-fit max-w-xs rounded-md bg-foreground px-3 py-1.5 text-xs text-background',className)}>
  {children}
 </div>;
}

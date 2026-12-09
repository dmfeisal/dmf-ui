import {useEffect,useRef,useState} from 'react';
import type {ComponentPropsWithoutRef} from 'react';
import {MinusIcon,PlusIcon} from './icons';
import {join,useControllableState} from './shared';

export type NumberFieldPresentation = 'label'|'icon-label'|'icon';

// Same rules as the Astro NumberField: bounds, step and the initial value must be finite, the step positive, and the
// initial value on the step grid anchored at min (or at the value when there is no min).
export function validateNumberField({min,max,step,value}:{min?:number;max?:number;step:number;value?:number}){
 if([min,max,value].some(item=>item!==undefined&&!Number.isFinite(item))||!Number.isFinite(step)||step<=0)throw new Error('NumberField requires finite bounds/value and a positive numeric step.');
 if(min!==undefined&&max!==undefined&&min>max)throw new Error('NumberField min must not exceed max.');
 if(value!==undefined&&((min!==undefined&&value<min)||(max!==undefined&&value>max)))throw new Error('NumberField initial value must be within its bounds.');
 const base=min??value??0;
 if(value!==undefined&&Math.abs((value-base)/step-Math.round((value-base)/step))>1e-7)throw new Error('NumberField initial value must match its native step grid.');
}

const decimalPlaces=(n:number)=>{const text=String(n);if(text.includes('e-'))return Number(text.split('e-')[1]);return (text.split('.')[1]??'').length;};
// null is an empty field; undefined is text that is not a number yet (for example "-" while typing).
const parseText=(text:string):number|null|undefined=>{if(text.trim()==='')return null;const parsed=Number(text);return Number.isFinite(parsed)?parsed:undefined;};
const formatValue=(value:number|null)=>value===null?'':String(value);

export type NumberFieldProps = Omit<ComponentPropsWithoutRef<'input'>,'id'|'type'|'value'|'defaultValue'|'min'|'max'|'step'|'onChange'|'size'|'readOnly'> & {
 id:string;
 label:string;
 value?:number|null;
 defaultValue?:number;
 min?:number;
 max?:number;
 step?:number;
 readOnly?:boolean;
 presentation?:NumberFieldPresentation;
 onValueChange?:(value:number|null)=>void;
};

export function NumberField({id,label,value,defaultValue,min,max,step=1,presentation='icon',onValueChange,disabled=false,readOnly=false,className,...props}:NumberFieldProps){
 validateNumberField({min,max,step,value:value??defaultValue});
 const [current,setCurrent] = useControllableState<number|null>(value,defaultValue??null,onValueChange);
 const [text,setText] = useState(()=>formatValue(current));
 const inputRef = useRef<HTMLInputElement|null>(null);
 const latest = useRef({current,value,defaultValue,setCurrent});
 latest.current = {current,value,defaultValue,setCurrent};

 // A change from outside (a controlled value) replaces the text; the user's own edits already match the value.
 useEffect(()=>{
  if(parseText(text)!==current) setText(formatValue(current));
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[current]);

 // Native form reset restores the input's own value attribute, so the text is set back once the reset has finished.
 useEffect(()=>{
  const form = inputRef.current?.form;
  if(!form) return;
  const onReset = () => setTimeout(()=>{
   const {current:now,value:controlled,defaultValue:initial,setCurrent:update} = latest.current;
   if(controlled===undefined){const next=initial??null;setText(formatValue(next));update(next);}
   else setText(formatValue(now));
  },0);
  form.addEventListener('reset',onReset);
  return ()=>form.removeEventListener('reset',onReset);
  // The reset handler reads the latest state through a ref, so the listener is attached once per form.
 },[]);

 const decimals = Math.max(decimalPlaces(step),decimalPlaces(min??0));
 const anchor = min??0;
 const clamp = (next:number) => Math.min(max??Infinity,Math.max(min??-Infinity,next));
 const atMin = current!==null && min!==undefined && current<=min;
 const atMax = current!==null && max!==undefined && current>=max;
 const stepBy = (direction:1|-1) => {
  let next: number;
  if(current===null) next = clamp(anchor);
  else {
   // From a value off the grid, the next grid value in the chosen direction; from a value on it, one step.
   const position = Number(((current-anchor)/step).toFixed(9));
   const index = direction>0 ? Math.floor(position)+1 : Math.ceil(position)-1;
   next = clamp(Number((anchor+index*step).toFixed(decimals)));
  }
  setText(formatValue(next));
  setCurrent(next);
 };
 const controlDisabled = disabled || readOnly;

 return <div data-slot="number-field" data-presentation={presentation} className={join('dmf-number-field',className)}>
  <label htmlFor={id} data-slot="label" className="flex min-w-0 items-center gap-2 text-sm leading-normal font-medium [overflow-wrap:anywhere]">{label}</label>
  <div className="dmf-number-control">
   <input {...props} ref={inputRef} id={id} type="number" value={text} min={min} max={max} step={step} disabled={disabled} readOnly={readOnly}
    onChange={event=>{
     const raw = event.currentTarget.value;
     setText(raw);
     const parsed = parseText(raw);
     if(parsed!==undefined) setCurrent(parsed);
    }}/>
   <div data-number-controls className="flex flex-wrap items-center gap-2">
    <StepButton direction={-1} label={label} presentation={presentation} disabled={controlDisabled||atMin} onStep={stepBy}/>
    <StepButton direction={1} label={label} presentation={presentation} disabled={controlDisabled||atMax} onStep={stepBy}/>
   </div>
  </div>
 </div>;
}

function StepButton({direction,label,presentation,disabled,onStep}:{direction:1|-1;label:string;presentation:NumberFieldPresentation;disabled:boolean;onStep:(direction:1|-1)=>void}){
 const action = direction===1?'Increase':'Decrease';
 const Icon = direction===1?PlusIcon:MinusIcon;
 return <button type="button" data-number-step={direction} className="dmf-number-step" aria-label={`${action} ${label}`} disabled={disabled} onClick={()=>onStep(direction)}>
  {presentation!=='label'&&<Icon size={18}/>}
  {presentation!=='icon'&&<span>{action}</span>}
 </button>;
}

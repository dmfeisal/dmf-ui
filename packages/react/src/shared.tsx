import {useCallback,useState} from 'react';

export const join = (...parts:(string|undefined|null|false)[]) => parts.filter(Boolean).join(' ');

// Controlled when the owner passes a value, uncontrolled otherwise. The change callback runs in both cases.
export function useControllableState<T>(controlled:T|undefined, defaultValue:T, onChange?:(value:T)=>void):[T,(next:T)=>void]{
 const [internal,setInternal] = useState<T>(defaultValue);
 const isControlled = controlled !== undefined;
 const value = isControlled ? controlled as T : internal;
 const set = useCallback((next:T)=>{if(!isControlled)setInternal(next);onChange?.(next);},[isControlled,onChange]);
 return [value,set];
}

const focusableSelector = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export function focusables(container:HTMLElement){
 return [...container.querySelectorAll<HTMLElement>(focusableSelector)].filter(element=>!element.hidden && !element.closest('[hidden]'));
}

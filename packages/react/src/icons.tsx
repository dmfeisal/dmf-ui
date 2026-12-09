import type {ReactNode,SVGProps} from 'react';

// Stroke icons drawn in the same 24-unit grid as the Astro components' Lucide icons, so the adapter needs no icon package.
type IconProps = Omit<SVGProps<SVGSVGElement>,'children'> & {size?:number};
function Icon({size=16,children,...props}:IconProps & {children:ReactNode}){
 return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{children}</svg>;
}
export const ChevronDownIcon = (props:IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6"/></Icon>;
export const ChevronLeftIcon = (props:IconProps) => <Icon {...props}><path d="m15 18-6-6 6-6"/></Icon>;
export const ChevronRightIcon = (props:IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6"/></Icon>;
export const CheckIcon = (props:IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5"/></Icon>;
export const EllipsisIcon = (props:IconProps) => <Icon {...props}><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></Icon>;
export const PlusIcon = (props:IconProps) => <Icon {...props}><path d="M5 12h14"/><path d="M12 5v14"/></Icon>;
export const MinusIcon = (props:IconProps) => <Icon {...props}><path d="M5 12h14"/></Icon>;
export const XIcon = (props:IconProps) => <Icon {...props}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></Icon>;
export const ChevronUpIcon = (props:IconProps) => <Icon {...props}><path d="m18 15-6-6-6 6"/></Icon>;

import type {ComponentPropsWithRef} from 'react';
import {ChevronLeftIcon,ChevronRightIcon,EllipsisIcon} from './icons';
import {join} from './shared';

// Mirrors the Astro Pagination parts. Links are native anchors; the current page carries aria-current and data-active.
export type PaginationProps = ComponentPropsWithRef<'nav'>;
export function Pagination({'aria-label':ariaLabel='Pagination',className,...props}:PaginationProps){
 return <nav {...props} aria-label={ariaLabel} data-slot="pagination" className={join('dmf-pagination',className)}/>;
}
export type PaginationContentProps = ComponentPropsWithRef<'ul'>;
export function PaginationContent({className,...props}:PaginationContentProps){
 return <ul {...props} data-slot="pagination-content" className={join('flex flex-row items-center gap-1',className)}/>;
}
export type PaginationItemProps = ComponentPropsWithRef<'li'>;
export function PaginationItem({className,...props}:PaginationItemProps){
 return <li {...props} data-slot="pagination-item" className={join(className)}/>;
}
export type PaginationLinkProps = ComponentPropsWithRef<'a'> & {href:string;isActive?:boolean;size?:'default'|'icon'};
export function PaginationLink({isActive=false,size='icon',className,...props}:PaginationLinkProps){
 return <a {...props} data-slot="pagination-link" data-active={isActive?'':undefined} aria-current={isActive?'page':undefined} className={join('data-active:bg-muted hover:bg-muted inline-flex h-8 items-center justify-center gap-1 rounded-lg text-sm font-medium transition-colors',size==='icon'?'size-8':'min-w-8 px-2.5',className)}/>;
}
export type PaginationPreviousProps = Omit<ComponentPropsWithRef<'a'>,'children'|'href'> & {href?:string;text?:string};
// Without href the control is the first page: it renders as a disabled item rather than a link.
export function PaginationPrevious({href,text='Previous',className,...props}:PaginationPreviousProps){
 const content = <><ChevronLeftIcon data-icon="inline-start" className="size-4"/><span className="hidden sm:block">{text}</span></>;
 if(href===undefined)return <span data-slot="pagination-link" aria-disabled="true" className={join('inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-muted-foreground',className)}>{content}</span>;
 return <a {...props} href={href} aria-label="Go to previous page" data-slot="pagination-link" className={join('hover:bg-muted data-[icon=inline-start]:pl-1.5 inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium',className)}>{content}</a>;
}
export type PaginationNextProps = PaginationPreviousProps;
// Without href the control is the last page: it renders as a disabled item rather than a link.
export function PaginationNext({href,text='Next',className,...props}:PaginationNextProps){
 const content = <><span className="hidden sm:block">{text}</span><ChevronRightIcon data-icon="inline-end" className="size-4"/></>;
 if(href===undefined)return <span data-slot="pagination-link" aria-disabled="true" className={join('inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-muted-foreground',className)}>{content}</span>;
 return <a {...props} href={href} aria-label="Go to next page" data-slot="pagination-link" className={join('hover:bg-muted data-[icon=inline-end]:pr-1.5 inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium',className)}>{content}</a>;
}
export type PaginationEllipsisProps = ComponentPropsWithRef<'span'>;
export function PaginationEllipsis({className,...props}:PaginationEllipsisProps){
 return <span {...props} data-slot="pagination-ellipsis" aria-hidden="true" className={join('flex size-8 items-center justify-center',className)}><EllipsisIcon className="size-4"/><span className="sr-only">More pages</span></span>;
}

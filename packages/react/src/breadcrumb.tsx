import type {ComponentPropsWithRef} from 'react';
import {ChevronRightIcon,EllipsisIcon} from './icons';
import {join} from './shared';

// Mirrors the Astro Breadcrumb parts (data-slot names and classes). The core stylesheet styles .dmf-breadcrumb.
export type BreadcrumbProps = ComponentPropsWithRef<'nav'>;
export function Breadcrumb({'aria-label':ariaLabel='Breadcrumb',className,...props}:BreadcrumbProps){
 return <nav {...props} aria-label={ariaLabel} data-slot="breadcrumb" className={join('dmf-breadcrumb',className)}/>;
}
export type BreadcrumbListProps = ComponentPropsWithRef<'ol'>;
export function BreadcrumbList({className,...props}:BreadcrumbListProps){
 return <ol {...props} data-slot="breadcrumb-list" className={join('text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm break-words sm:gap-2.5',className)}/>;
}
export type BreadcrumbItemProps = ComponentPropsWithRef<'li'>;
export function BreadcrumbItem({className,...props}:BreadcrumbItemProps){
 return <li {...props} data-slot="breadcrumb-item" className={join('inline-flex items-center gap-1.5',className)}/>;
}
export type BreadcrumbLinkProps = ComponentPropsWithRef<'a'> & {href:string};
export function BreadcrumbLink({className,...props}:BreadcrumbLinkProps){
 return <a {...props} data-slot="breadcrumb-link" className={join('hover:text-foreground transition-colors',className)}/>;
}
export type BreadcrumbPageProps = ComponentPropsWithRef<'span'>;
// The current page is announced as the current item and is not interactive.
export function BreadcrumbPage({className,...props}:BreadcrumbPageProps){
 return <span {...props} data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" className={join('text-foreground font-normal',className)}/>;
}
export type BreadcrumbSeparatorProps = ComponentPropsWithRef<'li'>;
// Decorative: hidden from assistive technology. Children replace the default chevron.
export function BreadcrumbSeparator({children,className,...props}:BreadcrumbSeparatorProps){
 return <li {...props} data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" className={join('[&>svg]:size-3.5',className)}>{children??<ChevronRightIcon/>}</li>;
}
export type BreadcrumbEllipsisProps = ComponentPropsWithRef<'span'>;
export function BreadcrumbEllipsis({className,...props}:BreadcrumbEllipsisProps){
 return <span {...props} data-slot="breadcrumb-ellipsis" role="presentation" aria-hidden="true" className={join('flex size-9 items-center justify-center',className)}><EllipsisIcon className="size-4"/><span className="sr-only">More pages</span></span>;
}

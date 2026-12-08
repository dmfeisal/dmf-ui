import type {ComponentPropsWithRef,ReactNode} from 'react';
import {join} from './shared';

// The scroll wrapper is focusable and labelled, so a narrow table can be scrolled from the keyboard. Density and
// striping are data attributes that the core stylesheet reads, as the Astro Table does.
export type TableProps = Omit<ComponentPropsWithRef<'table'>,'children'> & {caption?:string;density?:'default'|'compact';striped?:boolean;children?:ReactNode};
export function Table({caption,density='default',striped=false,className,children,...props}:TableProps){
 return <div data-slot="table-container" className="dmf-table-scroll" role="region" aria-label={caption?`${caption}: scrollable table`:'Scrollable table'} tabIndex={0}>
  <table {...props} data-slot="table" data-density={density} data-striped={String(striped)} className={join('dmf-table',className)}>
   {caption!==undefined&&<caption>{caption}</caption>}
   {children}
  </table>
 </div>;
}
export type TableHeaderProps = ComponentPropsWithRef<'thead'>;
export function TableHeader(props:TableHeaderProps){return <thead {...props} data-slot="table-header"/>;}
export type TableBodyProps = ComponentPropsWithRef<'tbody'>;
export function TableBody(props:TableBodyProps){return <tbody {...props} data-slot="table-body"/>;}
export type TableFooterProps = ComponentPropsWithRef<'tfoot'>;
export function TableFooter(props:TableFooterProps){return <tfoot {...props} data-slot="table-footer"/>;}
export type TableRowProps = ComponentPropsWithRef<'tr'>;
export function TableRow({className,...props}:TableRowProps){return <tr {...props} data-slot="table-row" className={join('dmf-table-row',className)}/>;}
export type TableHeadProps = ComponentPropsWithRef<'th'>;
export function TableHead({scope='col',className,...props}:TableHeadProps){return <th {...props} scope={scope} data-slot="table-head" className={join('dmf-table-head',className)}/>;}
export type TableCellProps = ComponentPropsWithRef<'td'>;
export function TableCell({className,...props}:TableCellProps){return <td {...props} data-slot="table-cell" className={join('dmf-table-cell',className)}/>;}
export type TableCaptionProps = ComponentPropsWithRef<'caption'>;
export function TableCaption({className,...props}:TableCaptionProps){return <caption {...props} data-slot="table-caption" className={join('text-muted-foreground mt-4 text-sm',className)}/>;}

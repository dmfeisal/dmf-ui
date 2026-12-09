import type {CSSProperties} from 'react';

export type Side = 'top'|'bottom'|'left'|'right';
export type Align = 'start'|'center'|'end';

export function assertPlacement(side:string, align:string){
 if(!['top','bottom','left','right'].includes(side)) throw Error('Placement received an unsupported side.');
 if(!['start','center','end'].includes(align)) throw Error('Placement received an unsupported align.');
}

/**
 * Inline placement of an absolutely positioned element inside a relative root (the trigger's box). side and
 * sideOffset place it on one edge; align and alignOffset place it along that edge. Collision detection is not
 * implemented, so the element can run past the viewport.
 */
export function placementStyle(side:Side, align:Align, sideOffset:number, alignOffset:number):CSSProperties{
 const placement:CSSProperties = {};
 if(side==='bottom'){placement.top='100%';placement.marginTop=sideOffset;}
 if(side==='top'){placement.bottom='100%';placement.marginBottom=sideOffset;}
 if(side==='right'){placement.left='100%';placement.marginLeft=sideOffset;}
 if(side==='left'){placement.right='100%';placement.marginRight=sideOffset;}
 if(side==='top'||side==='bottom'){
  if(align==='start'){placement.left=0;placement.marginLeft=alignOffset;}
  else if(align==='end'){placement.right=0;placement.marginRight=alignOffset;}
  else {placement.left='50%';placement.transform=`translateX(calc(-50% + ${alignOffset}px))`;}
 } else {
  if(align==='start'){placement.top=0;placement.marginTop=alignOffset;}
  else if(align==='end'){placement.bottom=0;placement.marginBottom=alignOffset;}
  else {placement.top='50%';placement.transform=`translateY(calc(-50% + ${alignOffset}px))`;}
 }
 return placement;
}

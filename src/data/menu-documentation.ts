import type {ComponentDoc} from './documentation';

export const menuComponents:ComponentDoc[]=[
 {slug:'menubar',name:'Menubar',category:'Navigation',description:'A horizontal bar of menus, such as File, Edit and View, with arrow-key movement between them.',usage:`import { Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarSeparator, MenubarShortcut } from 'dmf-ui/menubar';

<Menubar label="Application">
  <MenubarMenu>
    <MenubarTrigger>File</MenubarTrigger>
    <MenubarContent>
      <MenubarItem>New tab <MenubarShortcut>⌘T</MenubarShortcut></MenubarItem>
      <MenubarSeparator />
      <MenubarItem>Print</MenubarItem>
    </MenubarContent>
  </MenubarMenu>
</Menubar>`,options:[['label','string','None (names the menubar)']],notes:['Each menu is a dropdown menu. Its trigger, content and items use the same runtime as Dropdown Menu, so keyboard and pointer behaviour match it.','Left and Right arrows move between the menus. When a menu is open, they open the neighbouring menu; pointing at another trigger while a menu is open switches to it.','The menubar gets a name from label, because it is a menubar to screen readers.']},
 {slug:'context-menu',name:'Context Menu',category:'Disclosure',description:'A menu that opens at the pointer when a user right-clicks an area, or presses the context-menu key.',usage:`import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem } from 'dmf-ui/context-menu';

<ContextMenu>
  <ContextMenuTrigger>Right-click this area</ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem>Copy link</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>`,options:[['side','top | right | bottom | left','bottom'],['align','start | center | end','start'],['sideOffset','number','0']],notes:['Right-click, or the context-menu key and Shift+F10 on the focused area, open the menu. The area is focusable, so keyboard users can reach it.','Items, groups, radio and checkbox items, and submenus behave as in Dropdown Menu.','The menu is a dropdown anchored to a point. It does not replace the browser menu on text fields or links without this area around them.']},
];

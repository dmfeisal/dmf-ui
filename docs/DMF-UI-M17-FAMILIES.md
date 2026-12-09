# M17 — missing shadcn families (status)

Status: complete for the families M17 lists. Calendar, Date Picker and Chart were added in M28 ([M28 report](DMF-UI-M28.md)).

M17 is the roadmap milestone. The React parity record is a different report that carries the label M17; see [DMF-UI-M17.md](DMF-UI-M17.md).

| Family | How it is built | Parity record |
| --- | --- | --- |
| Input OTP | Own family: one native input over visual slots ([status](DMF-UI-M17-INPUT-OTP.md)) | 0 gaps |
| Scroll Area | Own family on native scrolling. The viewport is focusable and takes a `label`. No custom thumb: the browser scrollbar is used | 0 gaps; ScrollBar and its slots are intentional |
| Context Menu | Dropdown Menu root whose anchor moves to the pointer on right-click or Shift+F10 | 0 gaps; slot names are intentional (they belong to the menu runtime) |
| Menubar | Dropdown Menu per menu, with a menubar marker. Left and Right arrows move between menus and switch an open menu | 0 gaps; slot names are intentional (they belong to the menu runtime) |
| Data Table | A composition, not a family. Shown on the Table page with Checkbox, Dropdown Menu and Pagination. No runtime of its own | Not a shadcn family, so not in the record |
| Sonner | Matched by the existing Toast family, not a second toast family | Not a separate record entry: the record compares DMF families with shadcn families, and Sonner has no DMF family of its own |

## Why the menu families reuse the Dropdown Menu runtime

The Data Slot dropdown runtime finds its trigger and content by its own `dropdown-menu-*` slot names, and positions the content from the trigger's box. Menubar and Context Menu therefore render the Dropdown Menu parts and keep those slot names. Each part adds a marker (`data-menubar-part` or `data-context-menu-part`). The parity record lists those slot names as intentional, with the reason.

## Checks

- `tests/browser/dmf-ui-menus.mjs` (scenario `menus`): Menubar click, Left/Right arrow switching, Escape, focus return; Context Menu right-click position, Escape and Shift+F10; Scroll Area focus and overflow; axe in light and dark on all three pages.
- Baseline: all three families have axe results with no violations, and their no-JS status is recorded.
- Parity: `shadcn:check` passes with 0 gaps and 0 extra items.

## Notes on the work

- Menubar needed three fixes on the real runtime: arrow keys are read at the document, because the open menu is portalled out of the bar; focus is restored by the closing menu only after its exit, so the neighbour opens after that restore; and each menu has `role="none"` and each trigger `role="menuitem"` so the menubar is valid ARIA.
- Context Menu renders the Dropdown Menu root, so the runtime bundles with it. Without that root the runtime never binds.
- Input OTP's parity record had one gap on `main` (`stateHooks:aria-invalid`). It is recorded now as an intentional state hook.

# M19 — React parity, round 2 (status)

Status: the seven families M19 lists are in `@dmf-ui/react` as source. Nothing is packed or recorded; the version stays `0.2.0-alpha.0` until a consumer exists (see [roadmap](DMF-UI-ROADMAP.md)).

| Family | How it is built | Parity record | Not in this round |
| --- | --- | --- | --- |
| Accordion | Native buttons with `aria-expanded` and `aria-controls`; panels are `role=region` and hidden when closed. Value is the list of open items; `multiple` keeps several open. Arrow keys (vertical or horizontal), Home and End move between this accordion's triggers; disabled items are skipped | 0 gaps; extra props are the adapter's own | Panel height animation (the Astro runtime sets a height variable; React uses the Tailwind keyframes only) |
| Breadcrumb | Parts over `nav`, `ol`, `li`, with the Astro data-slot names and classes; the page item is `aria-current` and not a link | 0 gaps | Link `asChild` composition |
| Pagination | Parts over `nav`, `ul` and `li`. Previous and Next without an `href` render as disabled items, which is how the first and last page are shown. Links default to the icon size, as shadcn does | 0 gaps; `href` on Previous and Next is intentional | Page-number generation (the Astro component builds the window of pages; React takes the parts) |
| Table | Scrollable, focusable region around a native `table`, with `caption`, `density` and `striped` as data attributes read by the core stylesheet. Header, body, footer, row, head and cell parts | 0 gaps | Sticky header and column sizing |
| Sheet | A modal panel with `role=dialog` and `aria-modal`. Escape and the overlay close it; Tab stays inside it; focus moves in on open and returns to the trigger on close. Side defaults to `inline-end` | 0 gaps; the root wrapper and the portal are intentional decisions, and the SheetContent `side` default differs on purpose | Portal rendering, and the rest of the page is not made `inert` while the sheet is open |
| Number Field | A labelled `type=number` with step buttons. Bounds disable the matching button; a typed value is kept while it is not yet a number; form reset restores the value. Same validation rules as the Astro NumberField | No shadcn source; listed as DMF-only | Icon tooltips (the Astro version shows a Tooltip; React uses `aria-label` only) |
| Combobox | An input with `role=combobox` and a `role=listbox` that filters by each option's text. Single-select by default; `multiple` toggles options into chips, which stay open. Arrow keys move the highlight, Enter chooses, Escape closes, and leaving the field closes it. The field can show a trigger and a clear button. An empty message shows when nothing matches | 0 gaps | Placement props (the list sits below the input) |

## Parity record

`npm run react:check` covers 25 React families with no Combobox gaps. Combobox now has its trigger, value, clear, collection and chips parts (ComboboxChips, ComboboxChip, ComboboxChipsInput), and `showTrigger` and `showClear` on the input. ComboboxChip takes a `value` prop, which names the option it stands for, as the Astro chip does. ComboboxCollection renders its children directly and does not take an items array. The remaining gaps in the record are in other families. Differences that are deliberate are listed in [DMF-UI-REACT-PARITY-DECISIONS.json](DMF-UI-REACT-PARITY-DECISIONS.json), where each one has a reason. A decision only applies to a difference that exists, and a gap is never recorded as a decision.

Intentional decisions for this round are in `docs/DMF-UI-REACT-PARITY-DECISIONS.json`: optional `href` on Pagination Previous and Next, the Sheet root and portal, Sheet's logical default side, and the Combobox placement props and input slot.

## Verification

- `packages/react`: `npm test` passes 18 tests. The new file `tests/round-two.test.mjs` has 10: server markup for each family, the Accordion's single and multiple modes and keyboard order, NumberField bounds, typing and form reset, Combobox filtering and keyboard selection, and Sheet focus, Tab trapping and closing by Escape, overlay and button.
- The parity record is regenerated with `npm run react:write`; `npm run precheck` passes.
- The packed-consumer test (`npm run test:dmf-ui:react-consumer`) is not run here, because nothing is packed or recorded in this milestone.

# M18: React parity, round 1

Status: done for the six families in scope, in `@dmf-ui/react` (source, not yet packed or recorded). Versions do not change; M20 is the first recorded release.

Scope comes from the roadmap ([M18](DMF-UI-ROADMAP.md)): each React family matches its audited Astro entry, starting with Dialog, Tabs, Tooltip, Popover, Dropdown Menu and Toast. The React package has no Radix or Base UI dependency, so every family is a native implementation that follows the Data Slot and shadcn shape.

## Done

- **Tabs** (`packages/react/src/tabs.tsx`): Tabs, TabsList, TabsTrigger and TabsContent. Native tablist, tab and tabpanel roles; controlled and uncontrolled selection; horizontal and vertical orientation; automatic and manual activation; roving tab stop; arrow, Home and End keys with RTL handling. Ten tests in `packages/react/tests/tabs.test.mjs`. The React parity record has 10 matches and no gaps for Tabs; the 9 extra entries are React prop names the extractor does not see through shadcn's Base UI types.

- **Dialog** (`packages/react/src/dialog.tsx`): native `dialog` element with showModal where available, attribute fallback otherwise. Focus moves in on open and returns on close; Tab and Shift+Tab wrap inside; Escape and backdrop click call `onOpenChange`. Fourteen tests in `packages/react/tests/dialog.test.mjs`. Parity record: 17 matches, no gaps; the 5 shadcn items without a React counterpart (DialogOverlay, DialogPortal and their slots) are recorded as intentional because the top layer replaces them.

- **Tooltip** (`packages/react/src/tooltip.tsx`): hover after a delay, focus immediately; leave, blur and Escape close. TooltipProvider sets the default delay. Eleven tests; parity 0 gaps.
- **Dropdown Menu** (`packages/react/src/dropdown-menu.tsx`): all 15 shadcn parts, in place with no portal, with submenus. Arrow, Home, End and Escape keys, Tab closes, checkbox and radio items. Sixteen tests; parity 0 gaps.
- **Toast** (`packages/react/src/toast.tsx`): a small store (`createToastManager`, `toast`, `useToastManager`) with a labelled viewport. Auto-dismiss, pause on hover or focus, action and close. Eleven tests; parity 0 gaps.
- **Popover** (`packages/react/src/popover.tsx`): non-modal, in place, no portal. Escape, outside pointer press and focus leaving all close it; Escape returns focus to the trigger. Thirteen tests in `packages/react/tests/popover.test.mjs`. Parity record: 16 matches, no gaps.

## Remaining

Nothing in round 1. Round 2 (M19) is next.

Each family ships with its own tests, parity entries and README section.

## Not yet verified

- Browser behaviour in a real engine. Every family's tests run in JSDOM. Popover, Tooltip and Dropdown Menu have no collision handling; placement is shared in `src/placement.ts`. Dialog's native modal path (showModal, inert background, focus return in a real browser) has not been checked. The packed-consumer runner (`npm run test:dmf-ui:react-consumer`) and the optional browser review are still to run for this round.
- Visual styling is taken from the shared tokens and has not been compared with the Astro Tabs rendering.

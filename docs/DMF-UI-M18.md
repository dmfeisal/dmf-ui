# M18: React parity, round 1

Status: in progress. Tabs is done in `@dmf-ui/react` (source, not yet packed or recorded). Dialog, Popover, Tooltip, Dropdown Menu and Toast remain.

Scope comes from the roadmap ([M18](DMF-UI-ROADMAP.md)): each React family matches its audited Astro entry, starting with Dialog, Tabs, Tooltip, Popover, Dropdown Menu and Toast. The React package has no Radix or Base UI dependency, so every family is a native implementation that follows the Data Slot and shadcn shape.

## Done

- **Tabs** (`packages/react/src/tabs.tsx`): Tabs, TabsList, TabsTrigger and TabsContent. Native tablist, tab and tabpanel roles; controlled and uncontrolled selection; horizontal and vertical orientation; automatic and manual activation; roving tab stop; arrow, Home and End keys with RTL handling. Ten tests in `packages/react/tests/tabs.test.mjs`. The React parity record has 10 matches and no gaps for Tabs; the 9 extra entries are React prop names the extractor does not see through shadcn's Base UI types.

## Remaining

1. Dialog: focus trap, Escape, and focus return to the trigger.
2. Popover, Tooltip and Dropdown Menu: shared positioning and dismissal, built together.
3. Toast: live-region timing.

Each family ships with its own tests, parity entries and README section.

## Not yet verified

- Browser behaviour in a real engine. The Tabs tests run in JSDOM; the packed-consumer runner (`npm run test:dmf-ui:react-consumer`) and the optional browser review are still to run for this round.
- Visual styling is taken from the shared tokens and has not been compared with the Astro Tabs rendering.

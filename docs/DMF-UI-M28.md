# M28 — dashboard patterns (report)

Status: built, with one open gate. The roadmap lists "a real dashboard" as the condition for this milestone. The milestone was started before that condition was met, so the patterns are built from the composition alone and may change once a real dashboard exists.

Roadmap: [M28 in the roadmap](DMF-UI-ROADMAP.md). Ships in: a `dmf-ui` minor. Nothing is packed or recorded in this change, and the version is not bumped (`releases/README.md` applies when it is packed).

## What was added

| Item | How it is built | Where |
| --- | --- | --- |
| Calendar | Family. A month grid (`role="grid"`) with one tab stop, arrow, Home, End, PageUp and PageDown keys, month buttons, a selected day, optional `min` and `max`, and an optional hidden input. Selection dispatches `calendarchange`. | `src/components/dmf-ui/calendar/` |
| Date Picker | Composition: Popover trigger holding a Calendar, with the trigger text updated from `calendarchange`. No family of its own, which matches the shadcn/ui documentation (`vendor/shadcn/docs/date-picker.mdx`) and the existing Data Table treatment. | Calendar docs page; `src/components/docs/DatePickerPreview.astro` |
| Chart | Family. Bar and line charts drawn on the server as SVG from `labels` and `series`, with a legend for more than one series and a View data disclosure that gives the same numbers as a table. No chart library and no client script. | `src/components/dmf-ui/chart/` |
| Dashboard patterns | Guide page: layout, filters, tables, charts, loading and empty states, and an example. The preview combines stat cards, a chart and a table. | `src/data/dashboard-documentation.ts`, `src/components/docs/DashboardPreview.astro` |

## Decisions

- **Chart has no dependency.** shadcn/ui builds its chart on Recharts, a React library, and this package is Astro static. A React island would have broken the no-JS render and added a runtime. The chart is therefore SVG from props, with the data table in place of tooltips. Recorded per part in `docs/DMF-UI-SHADCN-PARITY-DECISIONS.json`.
- **Date Picker is a composition**, as the shadcn/ui docs have it and as Data Table was treated in M17. The roadmap called it a family. This report keeps it a composition, so no contract or export is added for it.
- **Calendar week starts on Sunday** and outside-month days are blank. Both are recorded as decisions.
- **Calendar state uses data and ARIA hooks** (`data-selected`, `aria-disabled`, `aria-current`), styled the way shadcn/ui styles its calendar.
- **Dashboard patterns is a guide, not a component entry.** The contract script treats every component entry as a family with a package export, so a pattern page cannot be one.

## Deferred

- **Range selection** is not built. shadcn/ui's `data-range-*` and `data-selected-single` hooks are recorded as open decisions (their reasons say so), not as intentional. They belong with range mode in a later round.
- **Hover tooltips** on charts are not built. The View data table is the replacement, and the tooltip indicator variants are recorded as intentional.

## Checks

- `npm run precheck` passes: tokens, upstream, contracts, shadcn parity (0 gaps, 0 extra), baseline and React parity.
- `npm test` passes after two count updates: the taxonomy test now expects 86 components, and the M16 batch file lists Calendar and Chart.
- `npm run check` (Astro type check) passes with no errors.
- `npm run build` builds 147 pages.
- Browser scenario `calendar` (new, `tests/browser/dmf-ui-calendar.mjs`) passes: keyboard movement, month paging, selection, the change event, the hidden input, and unavailable days.
- Browser scenario `baseline` passes after `baseline:write --browser`. Axe reports no violations for Calendar or Chart in light or dark. Calendar's no-JS render is `same`, and Chart's is `static`.
- Scenarios `taxonomy`, `documentation`, `search`, `shadcn-parity`, `documentation-layout`, `parts`, `selection`, `feedback`, `navigation-patterns`, `large-text-reflow` and `form-composition` pass.
- Manual check in the browser pane: the Calendar and Date Picker open, select, close and return focus; the chart and legend render; the dashboard guide has no page-level overflow at 375px.

## Known failures (not caused by this change)

- The docs suite (`npm run test:dmf-ui:docs`) stops at the `block-viewer` scenario: `[data-viewer-view=preview]` is covered by an `<ol>`. The same failure happens on a clean checkout of `HEAD`, so it predates M28.
- Scenarios `menus` and `data-display` fail on selectors that match more than one element (three menubar triggers; two table regions on the Table page). Neither target page changed in this work, so both are pre-existing, but this report did not run them on a clean `HEAD`.

## Setup note

Building the site needs `packages/core` built and `packages/react` installed, because the docs import the React adapter. `npm ci` at the root does not do this. The commands were `npm run build` in `packages/core`, then `npm install --ignore-scripts` in `packages/react`.

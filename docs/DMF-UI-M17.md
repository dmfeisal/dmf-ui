# React parity record (static)

**Status: complete for the static record.** This report was first written under the label M17. The roadmap's M17 is the missing Astro families (Context Menu, Menubar, Scroll Area, Input OTP, Data Table), which has not started. The React parity work is in the roadmap's M18 to M20 rounds. See [roadmap](DMF-UI-ROADMAP.md).

This record covers the React adapter (`packages/react`, `@dmf-ui/react`) against shadcn/ui base-nova. It uses the same extractor and status rules as the Astro record (`docs/DMF-UI-SHADCN-PARITY.json`). It is static: names, data-slot values, props and defaults, button variant axes and data attributes. Rendered measurement of the React components is not part of it yet.

- **Record:** `docs/DMF-UI-REACT-PARITY.json`, written by `scripts/react-parity.mjs`.
- **Decisions:** `docs/DMF-UI-REACT-PARITY-DECISIONS.json`.
- **Checks:** `npm run react:check` runs in `npm run precheck`. The record fails when it is stale or a decision matches nothing. Last run on 1 December 2026: passes.

## Results

13 React families map to shadcn families. Blocks, Text and the adapter's own helpers have no shadcn family and are listed as DMF-only.

| | Count |
| --- | --- |
| Match | 93 |
| Intentional | 31 |
| Gap | 0 |
| Differs | 0 |
| Extra | 13 |

"Extra" counts DMF props and attributes that shadcn does not have. They are listed per family in the record; none is a parity gap.

**Select (closed).** The earlier native `<select>` (16 gaps) was replaced with a custom listbox in `4283afb`, in the shadcn shape: Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem, SelectLabel and SelectSeparator. The two scroll buttons are recorded as `intentional`: the listbox scrolls natively inside its max-height container. This is a breaking change for React consumers and ships in `@dmf-ui/react` 0.2.0-alpha.0.

**Intentional (31)**
- Native inputs for checkbox and radio: no indicator element, as in the Astro record.
- Defaults the adapter sets: button `type`, alert and field `role`, the separator's `decorative`.
- Field, radio and select props that the React form needs: `onValueChange`, `onChange`, controlled `value`, `name`, `required`, `orientation`.
- Select: no portal or flip placement, and no scroll buttons.

## What's left

- **Astro:** nothing in the shadcn parity record is a gap. The families M17 adds on the roadmap are not started.
- **Dropdown Menu, two menus on one page:** not reproduced on 1 December 2026, in an isolated page or on the live preview. See [M16](DMF-UI-M16.md#dropdown-check-1-december-2026). It stays open until someone has repro steps.
- **Site build:** `npm run build` failed in the worktree on 1 December 2026 with a Rolldown tsconfig error (`Tsconfig not found astro/tsconfigs/strict`), on Node 26 and Node 24. Browser scenarios need the build, so they could not run. The Netlify preview was used instead for the dropdown check.

## Presets: theme only

AGENTS.md makes Nova the design profile and says presets change the theme only. The shadcn record compares against Nova's structure, so presets are checked separately.

- **Scenario:** `tests/browser/dmf-ui-preset-theme.mjs` renders every parity case under the `dmf` preset and under each other preset (`cb-ui`, `hui`, `qdi`, `portfolio`).
- **Compared:** height, padding, gaps, font size and weight, line height, letter spacing, border width and opacity. Colours, the corner radius and the font are theme properties and may differ.
- **Not compared:** width. It follows the preset's font (text, and an input's intrinsic size), so it is a theme effect.
- **Record:** `docs/DMF-UI-PRESET-THEME.json`. It fails when the set of structural differences changes; `DMF_UI_PRESET_WRITE=1` accepts a change.

**Result:** 203 cases under four presets, 0 structural differences. The presets change theme only, on the measured properties.

**Not checked by this:** the React components under presets, which are not rendered in this scenario.

# M17: Input OTP

**Status: Input OTP is built. The other M17 families are not started.** Roadmap: [M17](DMF-UI-ROADMAP.md#next).

## Scope so far

- **Family:** `src/components/dmf-ui/input-otp/` with `InputOTP`, `InputOTPGroup`, `InputOTPSlot` and `InputOTPSeparator`. Exported from `dmf-ui/input-otp` and the package barrel.
- **Design:** one native text input holds the value, so autofill, paste, password managers and form submission work as they do for any input. The slots are visual and hidden from assistive technology. A small runtime copies the input's value into the slots, keeps one active slot with a caret, mirrors `aria-invalid` to the root, and resets with the form. The shadcn version uses the `input-otp` library instead; that adds a runtime dependency, which DMF UI does not take.
- **Documentation:** entry in `src/data/input-otp-documentation.ts`, taxonomy in `contracts/taxonomy.json`, preview in `src/components/docs/ComponentPreview.astro`, catalog in `contracts/catalog.json`.
- **Parity record:** `docs/DMF-UI-SHADCN-PARITY.json` lists 12 matches, 24 intentional, 0 gaps. Each intentional entry has a reason in `docs/DMF-UI-SHADCN-PARITY-DECISIONS.json`.
- **Baseline:** regenerated. The Input OTP family has no axe or no-JavaScript result yet.

## Checks run

| Check | Result |
| --- | --- |
| `npm run contracts:check`, `shadcn:check`, `baseline:check`, `react:check` | Pass |
| `npm run check` (Astro type check) | 358 errors, all in `packages/react`, as before. None in the Input OTP files. |
| Runtime, Chromium (Playwright) | 13 checks pass: initial value, focus, typing, maxlength, backspace, blur, invalid state, reset and aria-hidden. The page used equivalent markup with the component's compiled script, not Astro's output. |

## Not done

- **Browser scenario and rendered parity:** `tests/browser/` has no Input OTP scenario, and the rendered measurement is not run. Both need a working site build.
- **Site build:** `npm run build` and `npm run dev` fail in this environment with `Tsconfig not found astro/tsconfigs/strict`. The docs page and the Input OTP component have not been rendered by Astro.
- **Package version:** the new export is a `dmf-ui` minor. The version is not bumped here; the bump belongs to the release that packs it.
- **React:** no React Input OTP yet. React parity is M18 or later.
- **Other M17 families:** Context Menu, Menubar, Scroll Area and Data Table.

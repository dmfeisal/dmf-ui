# DMF UI roadmap

Updated 3 December 2026 (first recorded 12 November 2026). This is the single place for direction and sequencing. Milestone reports (M1–M6, React alpha) remain the evidence for what each stage shipped; this page links to them instead of repeating them. Nothing here promises a date, a stable API or publication.

## Purpose

DMF UI is the owner's own design system. It has two jobs:

- **Past work:** reconstruct earlier client design systems faithfully, as presets that run on shared components.
- **Future work:** be the starting point for new products and brands, on the web and later on native platforms.

Every change is judged against both. A component that only fits one brand, or a preset that forks component behaviour, works against the system.

## Three layers

| Layer | What it holds | Rule |
| --- | --- | --- |
| **Core** | Components, semantic tokens, foundations, contracts. Nova style, Neutral base and theme by default. | Brand-free. Names describe roles (`--primary`), not brands. |
| **Presets** | `cb-ui`, `hui`, `qdi`, `portfolio`, plus the DMF default. Each sets colours, fonts and recorded exceptions on top of core. | Additive. A preset changes theme, never behaviour or structure. |
| **Adapters and patterns** | Astro (primary), React web alpha, future React Native and SwiftUI. Blocks and examples for real flows (authentication, merchant discovery). | Each platform owns rendering and accessibility; tokens and contracts are shared. |

The brand registry is `contracts/brands.json`; token source is `tokens/design.tokens.json`; cross-platform direction is [DMF-UI-PLATFORMS.md](DMF-UI-PLATFORMS.md).

## Where it stands

- Astro package `dmf-ui@0.7.1`, framework-neutral `@dmf-ui/core@0.1.0` and `@dmf-ui/react@0.2.0-alpha.0`, all private and experimental. React depends on core, not on the Astro package. dmf-web runs the recorded 0.7.0 archive.
- 86 Astro families, Authentication and discovery Blocks, 27 React families, including those added by [M18](DMF-UI-M18.md) and [M19](DMF-UI-M19.md). Counts come from `contracts/catalog.json`.
- Done: Astro shadcn/ui parity audit ([M15](DMF-UI-M15.md)) and parity fixes in six batches ([M16](DMF-UI-M16.md)). The Astro parity record has no gaps. The static React parity record has no gaps either: React Select is now a custom listbox ([React parity record](DMF-UI-M17.md), a report labelled M17 that is not the roadmap's M17).
- Done: foundations ([M1](DMF-UI-M1.md)), portable tokens in 0.3.0 ([tokens](DMF-UI-TOKENS.md)), Blocks ([M4](DMF-UI-M4-BLOCKS.md)), documentation and production quality ([M5](DMF-UI-M5.md)), React alpha ([notes](DMF-UI-0.5.0-REACT-ALPHA-RELEASE-NOTES.md)), Authentication Blocks ([M6.1](DMF-UI-M6.md), [M6.2](DMF-UI-M6-2-RESET.md), [M6.3](DMF-UI-M6-3-OTP.md)), Nova profile ([Nova](DMF-UI-NOVA.md)), 0.5.0 release, release records and the [new-brand guide](DMF-UI-NEW-BRAND.md) ([M7](DMF-UI-M7.md)), preset showcase pages in dmf-web ([M8](DMF-UI-M8.md)), shared core for React ([M9](DMF-UI-M9.md)), preset completeness from recorded sources ([M10](DMF-UI-M10.md)), docs site performance ([M11](DMF-UI-M11.md)), the 0.7.0 release (M12), the docs browser suite in CI ([M13](DMF-UI-M13.md)).
- Every archive given to dmf-web has a record in `releases/`. See `releases/README.md`.
- The 26 docs browser scenarios run in CI (`DMF UI browser`, 4 shards, about 2 min 20 s wall clock). The check stays non-blocking until 27 November 2026. After that, if it has had no flaky failures, the owner makes it required in the repository settings.
- 0.7.1 packs the shipped-file fixes made since 0.7.0 (Tabs, EmptyState and Button reflow) and drops the upstream name from example copy.

## Now

- **M14 — manual acceptance pass** (owner-run). Goal: check what CI cannot automate.
  - Safari and Firefox, including the geckodriver profile error that blocks Firefox automation.
- Real phones and tablets, password managers, and VoiceOver and NVDA, for the Authentication Blocks and the React adapter.
- *Ships in:* nothing, or `dmf-ui` patches for bugs it finds.

## Versions

Milestones are units of work; versions are what a consumer receives. A milestone that changes shipped files names the release it **ships in**. Milestones that only change tests or docs ship nothing, and several milestones can share one release. Archives are packed and recorded only when given to a consumer. The version rules are in `releases/README.md`.

## Next

M15 (parity audit) and M16 (parity fixes) are done for Astro and listed under "Where it stands". M17 (missing families) is done. M28 added Calendar and Chart as families and Date Picker as a composition. Next are the React rounds, M18 to M20.

"Parity" means matching shadcn/ui's Nova specification: variants, sizes, attributes, parts and behaviour. It does not mean adopting its runtime. DMF UI keeps native elements, Data Slot and its own enhancement scripts, and adds no Radix or Base UI dependency. Natural sizing, preset rules and the CB/HUI white-label exceptions still apply.

- **M15 and M16 — done.** See "Where it stands". They are not repeated here.
- **M17 — missing shadcn families.** Done: Input OTP, Scroll Area, Context Menu and Menubar are families; Data Table is a documented composition on the Table page; Sonner is matched by Toast ([status](DMF-UI-M17-FAMILIES.md), [Input OTP](DMF-UI-M17-INPUT-OTP.md)). Calendar, Date Picker and Chart wait for M28.
  - *Ships in:* a `dmf-ui` minor.

- **M18 — React parity, round 1. Done in source** ([report](DMF-UI-M18.md)). Dialog, Tabs, Tooltip, Popover, Dropdown Menu and Toast match their audited shadcn entries in the React parity record, with 0 gaps. React has 20 families; Astro has 84. Browser checks of the native modal path and packing are still open.
  - *Ships in:* `@dmf-ui/react` 0.2.0-alpha.n. These are not recorded until a consumer exists.
- **M19 — React parity, round 2.** Form and data families: Combobox, Number Field, Table, Pagination, Breadcrumb, Accordion and Sheet. Done as source; Combobox leaves out its trigger, value, clear and chips parts ([status](DMF-UI-M19.md)).
  - *Ships in:* `@dmf-ui/react` 0.2.0-alpha.n.
- **M20 — first recorded core and React release.** Pack and record both packages for a real consumer, the way `dmf-ui` is recorded.
  - **Needs:** a React consumer.
  - *Ships in:* `@dmf-ui/core` 0.1.0 and `@dmf-ui/react` 0.2.0. These are the first recorded release of each, and React drops its alpha tag.

## Later

Each item waits for the condition it names. Version numbers are assigned when the item is planned, not before.

**Cross-platform** (see [platform direction](DMF-UI-PLATFORMS.md))

- **M21 — native token outputs.** Generate React Native and Swift token files from `tokens/design.tokens.json`, checked like the CSS outputs. This is the prerequisite for M22 and M23.
  - *Ships in:* `@dmf-ui/core` 0.2.0, for the new exports.
- **M22 — React Native proof.** Button, Text, Input, Switch and Card, using the generated tokens and presets.
  - *Ships in:* a new package, starting at 0.1.0-alpha.1.
- **M23 — SwiftUI proof.** The same five components.
  - *Ships in:* a new Swift package, starting at 0.1.0-alpha.1.

**Patterns and presets**

- **M24 — `AuthCenteredTemplate`.** A shared sign-in page template covering logo, form, support and footer.
  - **Needs:** a second real authentication page to validate the API.
  - *Ships in:* a `dmf-ui` minor.
- **M25 — new-brand preset tooling.** A scaffold command that creates the files and checks the [new-brand guide](DMF-UI-NEW-BRAND.md) describes.
  - *Ships in:* nothing, because the scripts are not packed.
- **M26 — first future-product preset**, built through the guide and the tooling.
  - **Needs:** that product's brand direction.
  - *Ships in:* a `dmf-ui` minor.
- **M27 — Food Discovery templates.** Full pages built from the merchant Blocks.
  - **Needs:** that product's interaction and data requirements.
  - *Ships in:* a `dmf-ui` minor.
- **M28 — dashboard patterns. Done** ([report](DMF-UI-M28.md)). Calendar and Chart are families, Date Picker is a composition, and the dashboard guide shows layout, filters, tables and charts. It was started before its "needs a real dashboard" condition was met, so the patterns may change once a real dashboard exists.
  - *Ships in:* a `dmf-ui` minor, not yet packed.
- **M29 — tablet POS patterns.** Touch-first ordering and checkout layouts.
  - **Needs:** a POS product.
  - *Ships in:* a `dmf-ui` minor.
- **M30 — past-work source follow-ups.** A complete CB specification, HUI subheadline mapping, and dark palettes for CB UI, HUI and QDI.
  - **Needs:** new source files, or an owner decision to design dark variants as new work.
  - *Ships in:* a `dmf-ui` minor, or nothing if only records change.

## Deferred

Kept as milestones so their order is clear. None starts without an explicit decision.

- **M31 — stable API policy.** The 1.0 criteria, deprecation process and the gates for calling a family stable.
  - *Ships in:* nothing. It defines what 1.0.0 requires.
- **M32 — npm publication.** Publish the packages that meet M31's gates, instead of handing over archives.
  - **Needs:** M31.
  - *Ships in:* 1.0.0 for those packages.
- **M33 — templates registry.** Installable page templates.
  - **Needs:** M27–M29 to have produced templates worth registering.
- **M34 — WordPress integration and marketing Blocks.**
  - **Needs:** a concrete site.

New domain families are not planned without a concrete product.

## Standing constraints

- Keep the confidential naming rules in `AGENTS.md` for every preset, past or future.
- Natural sizing: no blanket 44px minimums. Header tools share 32px.
- CB and HUI filled primary actions keep white labels by owner preference. CB meets 4.5:1 (about 4.58:1, hover 5.46:1); HUI stays a recorded exception at about 4.29:1, not a WCAG AA pass.
- Released versions are immutable and recorded in `releases/`.
- **CI rule for browser suites** (decided in M13; applies to every future browser suite and deployment check):
  - **Triggers:**
    - Pull requests that change `src/`, `packages/`, `tokens/`, `contracts/`, `tests/browser/`, `scripts/` or build config. Docs-only PRs skip it.
    - A nightly full run on `main`.
    - A manual "Run workflow" trigger.
  - **Shape:**
    - The suite is sharded across parallel jobs on one Node version (24); the Node 22/24 matrix stays on the source checks.
    - Browser downloads are cached.
    - A failing scenario uploads its screenshots and axe results as artifacts.
  - **Adoption:** a new browser check starts non-blocking. It becomes required after two weeks without flaky failures. Full-suite-on-every-PR, nightly-only and required-from-day-one were rejected.

Each milestone is planned here and reported in its own `DMF-UI-M<n>.md`; reports are not merged into this page. Update this page when an item ships or the order changes; move finished items to "Where it stands" with a link to their report.

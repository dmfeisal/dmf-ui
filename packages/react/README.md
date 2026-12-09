# DMF UI React alpha

MerchantListingBlock adds a generic, host-rendered result list. Supply id/title, readonly items, getItemKey returning unique nonempty stable strings, and renderItem returning semantic item content. status is ready/loading/error; empty is derived from ready items. Loading/error hide stale cards and pagination without calling key/item callbacks. The result body is aria-busy only during loading; a separate polite status region uses loadingLabel or host statusMessage. Native section refs/attributes, configurable heading/copy and actions/pagination/emptyContent/errorContent/loadingContent/children are supported. Applications own retry, data, routing and focus. Static placeholders are decorative and unanimated. See docs/DMF-UI-MERCHANT-LISTING.md for API, independent consumer proof and acceptance limits.

HeroBlock is also exported from the existing package entry. Supply required id/title, optional eyebrow/description, headingLevel (h1/h2, default h1), layout (centered/split, default centered) and mediaPosition (start/end, default end). actions/media accept authored React nodes and children extend the copy. Native section props/ref are forwarded. Media position changes DOM order at every width. The static section adds no loading controller, image loader, router, effect or analytics. Use native anchors or the host link component; Button retains its native-button API. Import the shared stylesheet and render in .dmf-ui. See docs/DMF-UI-HERO-BLOCK.md for responsive behavior, tests and limitations.

Private proof `0.2.0-alpha.0`, not published. Alpha.0 replaces the native Select with a custom listbox and removes `SelectOption` (breaking; see the Select section). Alpha.5 depends on `@dmf-ui/core` (`packages/core`) instead of the Astro package `dmf-ui`; components and APIs are unchanged. Install the root repository dependencies, run `npm run build --prefix packages/core`, then run `npm ci` here and `npm test`. `npm run build` emits ESM, TypeScript declarations and third-party notices; `npm pack` builds before packing. Import components from `@dmf-ui/react` and styles from `@dmf-ui/react/styles.css` in a Tailwind v4 host. Supply a `.dmf-ui` ancestor and the same theme/preset attributes as the Astro foundation. The source is included for CSS class discovery, while runtime exports use compiled modules.

A separate Vite consumer installs packed archives and verifies production assets, TypeScript, native ESM imports, refs, simulated keyboard input and controlled forms. Run `npm run test:dmf-ui:react-consumer` from the root. The optional `test:dmf-ui:react-browser` command reviews its retained production build in Ego Browser. Chromium keyboard/touch, preset/theme, font, focus, mobile/RTL, 200% text and contrast checks pass; Safari desktop/narrow-frame checks passed for the earlier five-component scope. The expanded Badge/Alert fixture passes Chromium; Firefox and spoken screen-reader checks remain pending. Alpha.3 strengthens Input and Switch boundaries using existing semantic colors and provides explicit native-input focus. Its only DMF UI dependency is `@dmf-ui/core`, which has no Astro, Lucide or Data Slot dependency.

The current twenty-seven component families are Button, Text, Input, Switch, Card, Badge, Alert, Label, Textarea, Checkbox, Separator, Field, Radio Group, Select, Tabs, Dialog, Popover, Tooltip, Dropdown Menu, Toast, Accordion, Breadcrumb, Combobox, Number Field, Pagination, Sheet and Table. Alert also exports AlertTitle, AlertDescription and AlertAction. Tabs also exports TabsList, TabsTrigger and TabsContent. Dialog also exports DialogTrigger, DialogContent, DialogClose, DialogHeader, DialogFooter, DialogTitle and DialogDescription. Popover also exports PopoverTrigger, PopoverContent, PopoverHeader, PopoverTitle and PopoverDescription. Tooltip also exports TooltipTrigger, TooltipContent and TooltipProvider. Dropdown Menu and Toast export the parts described in their sections below. Combobox does not yet include its clear button, chips or collection parts ([M19 status](../../docs/DMF-UI-M19.md)).

Button uses the shared Fulldev-based variant definition. Text preserves author-selected heading semantics; Card is a non-interactive content container. Input forwards native React input props and refs. Switch is a labeled native checkbox with `role="switch"`; use `checked` plus `onChange` for controlled state, or `defaultChecked` for native uncontrolled state. Do not switch between those modes. Native required/disabled/name/value/form/reset behavior applies. Switch read-only behavior, unchecked-value submission, compact sizes and Astro controller attributes are not exposed.

The component package does not import React DOM or create roots. Hosts own rendering, hydration, controlled form reset and unmount. The source documentation proof uses Strict Mode, server rendering, hydration and an explicit unmount action. It sends no requests and disables its form until hydrated. Overlays and later families remain outside this proof.

React Native and SwiftUI cannot consume this CSS or browser implementation. `@dmf-ui/react/notices` includes core attribution and the bundled clsx license. React dependency licensing remains in the installed React distribution.

## Tabs

Tabs is a native tablist without Base UI or Radix. Supply `value` with `onValueChange` for controlled selection, or `defaultValue` for uncontrolled selection, and do not switch between the two. `orientation` is `horizontal` (default) or `vertical`. `activationMode` is `auto` (default: moving focus selects the tab) or `manual` (Enter or Space selects it). Each trigger needs a nonempty `value`; each `TabsContent` uses the same value.

Triggers are `button role="tab"` with `aria-selected`, `aria-controls` and roving `tabIndex`. Panels are `role="tabpanel"` with `aria-labelledby`. Inactive panels stay in the DOM with `hidden`, so every `aria-controls` target exists. Arrow keys move focus (Up and Down when vertical; in a right-to-left list Left moves forward), Home and End move to the first and last enabled tabs, and disabled tabs are skipped. With no matching selection, the first enabled tab is the one Tab reaches. Nested Tabs keep their own focus order. Tab ids are built from `useId` and the encoded value.

Limits: the component does not measure or animate an indicator, does not lazy-mount panels, and recomputes the reachable tab only when the list renders, so a tab disabled without a re-render of its list keeps its tab stop until the next render. Visual styling follows the shared tokens and is not compared pixel by pixel. See `docs/DMF-UI-M18.md` for round 1 status.

## Dialog

Dialog is built on the native `dialog` element, without Base UI or Radix. Supply `open` with `onOpenChange` for controlled use, or `defaultOpen` for uncontrolled use. `closeOnEscape` and `closeOnBackdropClick` default to true; set them to false for a dialog that must be answered. DialogContent is the element that is shown; put DialogTitle and DialogDescription inside it, and they label the dialog only while they are mounted.

Opening calls `showModal()` where the browser has it, which makes the page behind the dialog inert and places the dialog in the top layer. Where it does not, the dialog gets the `open` attribute and the page stays interactive. Focus moves to the first element marked `autofocus`, otherwise to the first focusable element. Tab and Shift+Tab wrap inside the dialog in both cases. Closing returns focus to the element that was focused before opening, if it still exists. Escape and a click outside the box call `onOpenChange(false)`; the host decides whether to close.

DialogContent shows a close button unless `showCloseButton={false}`. DialogFooter accepts `showCloseButton` for a labelled Close button. DialogOverlay and DialogPortal do not exist: the native top layer and `::backdrop` take their place. Dialog does not lock page scroll, and it does not animate. Style the backdrop with `backdrop:` utilities.

Limits: the modal behaviour, inert background and focus return are native, and this package's tests run in JSDOM, which has no `showModal()`. Those tests cover the attribute fallback and the wrapper's own behaviour. A real browser check of the modal path is still pending.

## Popover

Popover is non-modal and renders in place, without a portal, positioned against its trigger. Supply `open` with `onOpenChange` for controlled use, or `defaultOpen` for uncontrolled use. PopoverTrigger toggles it. Opening moves focus to the first focusable element in PopoverContent, or to PopoverContent itself. The content is always mounted and `hidden` while closed, so `aria-controls` always resolves.

Escape closes it and returns focus to the trigger. A pointer press outside the root closes it, and so does focus moving to an element outside it. `closeOnEscape` and `closeOnClickOutside` default to true. PopoverTitle and PopoverDescription label the content only while mounted.

`side` (top, bottom, left, right; default bottom), `align` (start, center, end; default center), `sideOffset` and `alignOffset` place the content with inline styles. Collision detection and flipping are not implemented, so keep the trigger away from the edge of the viewport or use a side with room.

Limits: no portal, no collision handling, no scroll locking, and no animation. The tests run in JSDOM; real placement and focus behaviour in a browser are not yet verified.

## Tooltip

Tooltip shows on hover after its `delay` (default 0 ms; set it on TooltipProvider to change the default for a group, or on Tooltip to override it) and on keyboard focus straight away. It closes when the pointer leaves, when focus leaves, and on Escape. TooltipContent is always mounted and hidden while closed, so the trigger's `aria-describedby` resolves while it is open. Controlled with `open` and `onOpenChange`, or uncontrolled with `defaultOpen`. TooltipContent takes `side`, `align`, `sideOffset` and `alignOffset`. TooltipProvider renders no element. Tooltip has no collision handling.

## Dropdown Menu

DropdownMenu renders in place, positioned against its trigger; there is no portal. Trigger, Content, Group, Label, Item, CheckboxItem, RadioGroup and RadioItem, Separator, Shortcut, Sub, SubTrigger and SubContent are exported. Supply `open` with `onOpenChange` or `defaultOpen`.

The menu is always mounted and hidden while closed. Opening moves focus to the first enabled item. Arrow keys, Home and End move between enabled items; in a submenu, ArrowRight from the SubTrigger opens it, and ArrowLeft or Escape closes it and returns focus to the SubTrigger. Escape and Tab close the menu and return focus to the trigger. A pointer press outside, or focus leaving the menu, closes it. Choosing an Item runs its onClick and closes the menu. CheckboxItem and RadioItem toggle their state through click, Enter or Space, and stay open. Disabled items are skipped by the keyboard.

SubContent takes `side` (default right), `align` (default start), `sideOffset` (default 0) and `alignOffset` (default -3), as in shadcn. DropdownMenuPortal renders its children in place. Collision handling and typeahead are not implemented.

## Toast

Toast is built on a small store rather than Base UI. `createToastManager()` returns a manager with `add`, `close` and `subscribe`; `toast` is the default manager. Toaster renders a provider, a labelled `section` region ("Notifications") and every open toast. `ToastProvider` supplies a different manager; `useToastManager()` returns `{toasts, add, close}` for the nearest manager.

`add({title, description, type, duration, action})` returns the toast's id. Types are default, success, info, warning and error; an error toast is announced with `role="alert"`, the others with `role="status"`. A toast closes itself after `duration` (default 5000 ms; zero keeps it until closed). Hovering it, or focusing inside it, pauses the timer, and the time that was left is kept for when it resumes. ToastAction runs the action's `onClick` and closes the toast. ToastClose has an accessible name of "Close". ToastPortal renders in place.

Limits: no swipe gestures, no stacking animation, no pause-on-window-blur. The toast viewport is a fixed-position region at the bottom right; style it for other positions.

## Badge and Alert

Badge defaults to a static `span`. Set `as="a"` and a required `href` for native navigation; anchor refs and native link props are supported. Variants: default, secondary, destructive, outline, ghost and link. Text supplies the status meaning; badges do not announce changes automatically. Button rendering is not exposed.

Alert defaults to a static `div` with `role="note"`. Authors may explicitly choose `role="status"` or `role="alert"`; there is no automatic live region, focus transfer, dismissal or timer. AlertTitle, AlertDescription and AlertAction are native div containers with refs. Authors supply heading semantics inside the title, connect labels/descriptions with native attributes, and provide real links/buttons inside the action area. Variants: default and destructive.

```tsx
<Alert aria-labelledby="preview-title">
  <AlertTitle id="preview-title">Local preview</AlertTitle>
  <AlertDescription>Values stay on this page.</AlertDescription>
  <AlertAction>
    <Badge as="a" href="#preferences" variant="link">Review preferences</Badge>
  </AlertAction>
</Alert>
```

The expanded packed fixture checks typed link/ref contracts, static versus opt-in announcement semantics, independent-root IDs, all content refs and cleanup, and both-preset SSR hydration. This content-only checkpoint originally had four adapter tests and five packed tests; later batches extend it below. The alpha version remains unchanged during this unpublished local iteration.

## Native form primitives

Label forwards native label props/ref. Associate it using `htmlFor` and a unique control ID, or nest the control. It does not generate names or a disabled state. Use natural label content and padding appropriate to the host; no blanket 44px minimum is imposed.

Textarea forwards native textarea props/ref, including controlled `value`/`onChange`, `defaultValue`, required/disabled, name, form, rows and authored ARIA descriptions/errors. It resizes vertically, wraps within its container and uses a visible keyboard outline. Hosts own controlled reset and error messages; no validation message is invented.

Checkbox is a native checkbox with native browser artwork, accent color and focus outline. It supports refs, checked/onChange or defaultChecked, required/disabled/name/value/form and native reset. There is no Switch role or custom SVG controller. `type`, `role`, children, size and readOnly are excluded. Set `indeterminate` through the native ref; it is not an SSR attribute or a separate controlled prop. The host owns resetting that imperative state. Native artwork varies by browser and system palette.

Separator defaults to a decorative horizontal div (`role="none"`). Use `decorative={false}` for `role="separator"` and an explicit horizontal/vertical orientation. A vertical separator needs a parent with available height. It has no children, tabIndex or adjustable-value contract; it is not an interactive splitter.

```tsx
<Label htmlFor="notes">Notes</Label>
<Textarea id="notes" name="notes" defaultValue="" />
<Label className="min-h-[44px]">
  <Checkbox name="includeDetails" defaultChecked />Include optional details
</Label>
<Separator decorative={false} />
```

The native-control checkpoint had five adapter tests and six packed-consumer tests; the composition batch below extends those checks. Safari's historical review covers the original five families; the added native controls still need Safari/Firefox, spoken-reader and real-device verification.

## Card and Field composition

CardHeader, CardTitle, CardDescription, CardAction, CardContent and CardFooter are optional content containers inside the existing padded Card. They add no extra inline padding. Card remains a non-interactive div; child links/buttons own actions. CardTitle defaults to div; `as="h2"` (or another h1–h6) chooses authored heading semantics and the native ref type. Other Card parts are divs. Header positions an authored action in a second column; content/footer wrap naturally. This does not add a linked-card or navigation API.

Field, FieldGroup, FieldContent, FieldLabel, FieldTitle, FieldDescription, FieldError, FieldSet, FieldLegend and FieldSeparator provide form composition. Field defaults to a div group and supports vertical, horizontal and responsive orientation. Responsive fields change within the named container supplied by FieldGroup. Hosts align native controls with their chosen label target sizes. `data-invalid`/`data-disabled` style a group; they do not validate or disable inputs.

FieldSet/FieldLegend are native fieldset/legend elements. FieldSet disabled propagates natively to its controls. FieldLabel is a native label, FieldDescription is a paragraph, and FieldTitle is a static div (not a label or heading). FieldContent and FieldGroup are div containers. No polymorphic span/div mode is exposed for these parts. FieldSeparator adds decorative lines around optional authored text.

FieldError renders nothing without meaningful errors or children. The optional `errors` array accepts `{message?: string}` entries and undefined; messages are trimmed, empty messages discarded and duplicates removed. Authored children override the error array. The default role is alert, matching the core; hosts may choose status/note for less urgent content. The component neither validates nor generates messages, IDs or control associations. Hosts decide when to mount/update errors and connect them with aria-describedby and aria-invalid. Spoken announcements remain unverified.

```tsx
<Card>
  <CardHeader><CardTitle as="h2">Preferences</CardTitle></CardHeader>
  <CardContent>
    <FieldSet>
      <FieldLegend>Local values</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="notes">Notes</FieldLabel>
          <FieldContent>
            <Textarea id="notes" aria-describedby="notes-help" />
            <FieldDescription id="notes-help">Values stay on this page.</FieldDescription>
          </FieldContent>
        </Field>
      </FieldGroup>
    </FieldSet>
  </CardContent>
</Card>
```

Current validation: six adapter tests and seven clean packed-consumer tests, plus the expanded Chrome matrix. Core 0.4.0 and unpublished React alpha.3 are unchanged. The new composition batch remains outside the earlier Safari/hosted CI evidence.

## Native selection controls

RadioGroup renders a fieldset with radiogroup semantics; give it a FieldLegend or authored accessible name. Its items are native radio inputs. Supply one shared name for form submission; omitted names use a unique React ID to isolate groups. Use value/onValueChange together for controlled selection or defaultValue for native uncontrolled selection. Keep the mode stable. Group required/disabled propagate to items; an item can be individually disabled. Hosts reset controlled values. Item checked/defaultChecked/name/type/readOnly overrides are excluded; items require a RadioGroup ancestor. Native browser arrows and label activation handle interaction without an adapter keyboard controller.

Select is a custom listbox in the shadcn shape: Select (root), SelectTrigger (a button with role combobox), SelectValue, SelectContent (role listbox, hidden while closed), SelectItem (role option), SelectGroup, SelectLabel and SelectSeparator. Select takes value/defaultValue, onValueChange, name, disabled and required; it submits its value through a hidden input and resets with its enclosing form. Keyboard: Arrow keys, Home/End, Enter/Space to choose, Escape and Tab to close, and type-ahead. The listbox is positioned below the trigger with CSS and does not portal or flip. required is exposed as aria-required on the trigger only, so validate the value in the host. This replaces the earlier native select API: SelectOption children are no longer supported.

The selection batch passes seven adapter tests and eight packed-consumer tests, including five new refs, type contracts, independent radio names, controlled/native resets, multiple selections and both-preset SSR hydration. Chrome checks native radio arrows/disabled skipping, Select typeahead and disabled optgroup semantics, validation, submission/reset and forced-colors focus. Safari/Firefox, spoken readers and physical-device pickers remain pending. Versions remain core 0.4.0 and unpublished React alpha.3.
## SignInBlock composition

The experimental `SignInBlock` is exported from `@dmf-ui/react`. Import `@dmf-ui/react/styles.css` once and render inside `.dmf-ui`. It uses existing Card, Field, Input, Button and Alert parts, with no auth service, transport, storage, effect or global listener.

```tsx
import {SignInBlock} from '@dmf-ui/react';
import '@dmf-ui/react/styles.css';

<SignInBlock id="account" action="/account/sign-in" />
```

`id` and a real host `action` are required; method is POST. Native form props/ref and `onSubmit` are forwarded. Email and password are required, with username/current-password autocomplete. `email` is the initial/reset default of an uncontrolled native input, not its controlled current value. There is no initial password prop. Read values before setting `pending`, since pending/disabled disable the fieldset. `submitDisabled` guards submission without preventing editing.

Title/description, email/password/help/error copy, `errorTitle`, submit/pending labels and optional recovery/signup links are configurable. `headingLevel` is h1/h2/h3, default h2. `fields`, `footer` and children correspond to the Astro fields/footer/default slots. Label added controls and avoid nested forms. Use a different id for every instance. The host owns validation decisions, reset policy, session/CSRF handling, account-existence policy, announcements and navigation. A stable submit label and separate pending status avoid changing the action name while busy.

Run the normal locked packed-consumer test. Its independent `/sign-in.html` page is a guarded local preview: credentials are not read, sent or stored. The fixture has a separate SSR/hydration, type/ref, reset, localization and host-state suite. `DMF_UI_TEST_REACT_SCENARIO=sign-in npm run test:dmf-ui:react-browser -- <react-consumer> <astro-consumer>` selects scoped browser verification. Create the optional Astro consumer with `npm run test:dmf-ui:blocks-consumer -- --keep`.

No generic SignInFormBlock alias, new package, registry installer, React Native or stable API guarantee is added. See `docs/DMF-UI-SIGN-IN-COMPOSITION.md` for evidence and limits.

## SearchFiltersBlock and discovery example

Verification runs serially with a 256 MiB V8 old-space limit and per-test deadlines. Use the repository's packed-consumer runner for external RSS/output/deadline guards and the exclusive verification lock. DOM identity checks use bounded diagnostics rather than printing cyclic React/jsdom graphs. See `docs/DMF-UI-MEMORY-VERIFICATION.md` for measured scope and limits; do not launch overlapping retries.

`SearchFiltersBlock` is available from `@dmf-ui/react`. It composes native Input, Select and Checkbox with a GET form, visible labels, optional facets, host error, pending/disabled state and native form props/ref. `query`, `selectedValue` and each facet's `checked` supply uncontrolled initial/reset defaults. Native reset restores those defaults without changing the URL or submitting. `fields` and children are host extension points; use unique IDs and label custom controls. Capture FormData before disabling fields. `pendingLabel` is separately announced while the submit label stays stable.

```tsx
<SearchFiltersBlock id="filters" action="/catalog/"
  options={[{value:'cafe',label:'Café'}]}
  filters={[{name:'photos',label:'With photos',value:'yes'}]} />
```

The repository's `examples/discovery.tsx` composes this form with MerchantListingBlock and MerchantCard. URL parsing, history, pagination, filtering six illustrative records, clear-filter policy and recovery belong to that example host, not the Block. It is copyable source, not a public Template or package export. Static documentation explains its no-JavaScript limitation: a real host must render native GET results. The example's enhanced state controls never fabricate requests.

Run `test:dmf-ui:react-consumer -- --keep` at the repository root for an installed-package proof. The runner copies the same example source, changing its UI import to the public package, with the fixture lock graph unchanged. Select `DMF_UI_TEST_REACT_SCENARIO=discovery` for browser acceptance. See `docs/DMF-UI-DISCOVERY.md` for scope and remaining manual acceptance.

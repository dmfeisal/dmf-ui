import {
  calendarRows,
  clampToView,
  focusDayFor,
  monthCaption,
  shiftDay,
  shiftView,
  viewFromText,
  viewKey,
  weekdayOf,
  type View,
} from './grid';

export {};

// Keyboard: arrows move by day and week, Home and End move to the start and end of the week, PageUp and PageDown
// move by month (with Shift, by year). Moving past the visible month shows the month of the focused day.
// Clicking a day selects it and dispatches a `calendarchange` event with detail.value (YYYY-MM-DD).

const owners = new Map<HTMLElement, AbortController>();

function read(root: HTMLElement) {
  return {
    view: viewFromText(root.dataset.view!),
    selected: root.dataset.selected || undefined,
    min: root.dataset.min || undefined,
    max: root.dataset.max || undefined,
    today: root.dataset.today || undefined,
    locale: root.dataset.locale || 'en-US',
    focus: root.dataset.focus!,
  };
}

// Redraws the month from the root's data attributes. `focus` is the day that takes tab focus after the redraw.
function draw(root: HTMLElement, focus: string) {
  const state = read(root);
  const view: View = state.view;
  root.dataset.focus = focus;
  root.querySelector<HTMLElement>('[data-calendar-caption]')!.textContent = monthCaption(view, state.locale);
  root.querySelector<HTMLElement>('[data-calendar-body]')!.innerHTML = calendarRows(view, {
    selected: state.selected,
    min: state.min,
    max: state.max,
    today: state.today,
    focus,
    locale: state.locale,
  });
  const hidden = root.querySelector<HTMLInputElement>('[data-calendar-value]');
  if (hidden) hidden.value = state.selected ?? '';
}

function focusDay(root: HTMLElement, iso: string) {
  root.querySelector<HTMLButtonElement>(`[data-calendar-day="${iso}"]`)?.focus();
}

function onKeydown(root: HTMLElement, event: KeyboardEvent) {
  const target = event.target as HTMLElement;
  const iso = target.dataset?.calendarDay;
  if (!iso) return;

  const step: Record<string, number> = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7};
  let next: string | undefined;
  if (event.key in step) {
    next = shiftDay(iso, step[event.key]);
  } else if (event.key === 'Home') {
    next = shiftDay(iso, -weekdayOf(iso));
  } else if (event.key === 'End') {
    next = shiftDay(iso, 6 - weekdayOf(iso));
  } else if (event.key === 'PageUp' || event.key === 'PageDown') {
    const months = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
    const view = shiftView(read(root).view, months);
    next = clampToView(iso, view);
  }
  if (!next) return;

  event.preventDefault();
  root.dataset.view = viewKey(viewFromText(next));
  draw(root, next);
  focusDay(root, next);
}

function onClick(root: HTMLElement, event: MouseEvent) {
  const button = (event.target as Element).closest<HTMLButtonElement>('button');
  if (!button || !root.contains(button)) return;

  if (button.hasAttribute('data-calendar-prev') || button.hasAttribute('data-calendar-next')) {
    const months = button.hasAttribute('data-calendar-prev') ? -1 : 1;
    const state = read(root);
    const view = shiftView(state.view, months);
    root.dataset.view = viewKey(view);
    draw(root, clampToView(state.focus, view));
    return;
  }

  const iso = button.dataset.calendarDay;
  if (!iso || button.getAttribute('aria-disabled') === 'true') return;
  root.dataset.selected = iso;
  root.dataset.view = viewKey(viewFromText(iso));
  draw(root, iso);
  focusDay(root, iso);
  root.dispatchEvent(new CustomEvent('calendarchange', {bubbles: true, detail: {value: iso}}));
}

function initialize() {
  for (const root of document.querySelectorAll<HTMLElement>('[data-slot=calendar]')) {
    if (owners.has(root)) continue;
    const abort = new AbortController();
    owners.set(root, abort);
    const signal = abort.signal;
    root.addEventListener('keydown', event => onKeydown(root, event), {signal});
    root.addEventListener('click', event => onClick(root, event), {signal});
    // A form reset restores the input's default value, and the grid should follow it. The reset event fires before
    // the controls reset, so the redraw waits a tick and then writes the authored selection back.
    root.querySelector<HTMLInputElement>('[data-calendar-value]')?.form?.addEventListener(
      'reset',
      () =>
        setTimeout(() => {
          if (signal.aborted) return;
          const selected = root.dataset.defaultSelected || undefined;
          root.dataset.selected = selected ?? '';
          root.dataset.view = root.dataset.defaultView!;
          draw(root, focusDayFor(viewFromText(root.dataset.defaultView!), selected));
        }, 0),
      {signal},
    );
  }
}

initialize();
document.addEventListener('astro:page-load', initialize);
document.addEventListener('astro:before-swap', () => {
  for (const abort of owners.values()) abort.abort();
  owners.clear();
});

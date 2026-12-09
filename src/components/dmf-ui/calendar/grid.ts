// Pure date helpers for Calendar. Dates are ISO strings (YYYY-MM-DD) and all arithmetic runs in UTC, so the
// grid does not shift with the viewer's time zone. The server render (calendar.astro) and the client runtime
// (runtime.ts) both build the same markup from calendarRows(), so they cannot drift apart.

export type View = {y: number; m: number}; // m is 0-based

const pad = (n: number) => String(n).padStart(2, '0');

export function isoOf(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

export function parseIso(iso: string): {y: number; m: number; d: number} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new RangeError(`Calendar expects YYYY-MM-DD dates, got "${iso}".`);
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const check = new Date(Date.UTC(y, m, d));
  if (check.getUTCMonth() !== m || check.getUTCDate() !== d) {
    throw new RangeError(`Calendar received an impossible date, "${iso}".`);
  }
  return {y, m, d};
}

// Accepts YYYY-MM or YYYY-MM-DD and returns the month it belongs to.
export function viewFromText(text: string): View {
  if (/^\d{4}-\d{2}$/.test(text)) {
    const [y, m] = text.split('-').map(Number);
    if (m < 1 || m > 12) throw new RangeError(`Calendar received an impossible month, "${text}".`);
    return {y, m: m - 1};
  }
  const {y, m} = parseIso(text);
  return {y, m};
}

export const viewKey = (view: View): string => `${view.y}-${pad(view.m + 1)}`;

export function shiftView(view: View, months: number): View {
  const total = view.y * 12 + view.m + months;
  return {y: Math.floor(total / 12), m: ((total % 12) + 12) % 12};
}

export function daysInView(view: View): number {
  return new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
}

export function shiftDay(iso: string, days: number): string {
  const {y, m, d} = parseIso(iso);
  const next = new Date(Date.UTC(y, m, d + days));
  return isoOf(next.getUTCFullYear(), next.getUTCMonth(), next.getUTCDate());
}

// 0 = Sunday ... 6 = Saturday.
export function weekdayOf(iso: string): number {
  const {y, m, d} = parseIso(iso);
  return new Date(Date.UTC(y, m, d)).getUTCDay();
}

export function clampToView(iso: string, view: View): string {
  const {d} = parseIso(iso);
  return isoOf(view.y, view.m, Math.min(d, daysInView(view)));
}

export function monthCaption(view: View, locale: string): string {
  return new Intl.DateTimeFormat(locale, {month: 'long', year: 'numeric', timeZone: 'UTC'}).format(
    new Date(Date.UTC(view.y, view.m, 1)),
  );
}

export function dayLabel(iso: string, locale: string): string {
  const {y, m, d} = parseIso(iso);
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m, d)));
}

// Sunday-first column headers. 2024-01-07 was a Sunday.
export function weekdayNames(locale: string): {short: string; long: string}[] {
  return Array.from({length: 7}, (_, i) => {
    const date = new Date(Date.UTC(2024, 0, 7 + i));
    return {
      short: new Intl.DateTimeFormat(locale, {weekday: 'short', timeZone: 'UTC'}).format(date),
      long: new Intl.DateTimeFormat(locale, {weekday: 'long', timeZone: 'UTC'}).format(date),
    };
  });
}

// The one day that takes keyboard focus in the grid: the selected day when it is in view, else the first day.
export function focusDayFor(view: View, selected?: string): string {
  if (selected && viewKey(viewFromText(selected)) === viewKey(view)) return selected;
  return isoOf(view.y, view.m, 1);
}

export type RowOptions = {
  selected?: string;
  min?: string;
  max?: string;
  today?: string;
  focus: string;
  locale: string;
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// The <tr> rows for one month. Days outside the view are empty cells, so each month starts on its weekday.
export function calendarRows(view: View, options: RowOptions): string {
  const leading = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const cells: (string | null)[] = Array.from({length: leading}, () => null);
  for (let day = 1; day <= daysInView(view); day++) cells.push(isoOf(view.y, view.m, day));
  while (cells.length % 7) cells.push(null);

  const rows: string[] = [];
  for (let start = 0; start < cells.length; start += 7) {
    const row = cells.slice(start, start + 7).map(iso => {
      if (!iso) return '<td role="gridcell"></td>';
      const selected = iso === options.selected;
      const unavailable = (options.min !== undefined && iso < options.min) || (options.max !== undefined && iso > options.max);
      const today = iso === options.today;
      // State is styled through data and ARIA hooks, the same way shadcn/ui styles its calendar.
      const classes = [
        'inline-flex size-9 items-center justify-center rounded-md text-sm font-normal whitespace-nowrap transition-colors',
        'outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'not-data-[selected=true]:hover:bg-accent not-data-[selected=true]:hover:text-accent-foreground',
        'data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground data-[selected=true]:hover:bg-primary/90',
        'aria-[current=date]:border aria-[current=date]:border-input aria-[current=date]:font-medium',
        'aria-disabled:pointer-events-none aria-disabled:text-muted-foreground aria-disabled:opacity-50',
      ].join(' ');
      return `<td role="gridcell" class="p-0 text-center" aria-selected="${selected}"><button type="button" data-calendar-day="${iso}" data-selected="${selected}" tabindex="${iso === options.focus ? 0 : -1}" aria-label="${escapeHtml(dayLabel(iso, options.locale))}"${today ? ' aria-current="date"' : ''}${unavailable ? ' aria-disabled="true"' : ''} class="${classes}">${parseIso(iso).d}</button></td>`;
    });
    rows.push(`<tr role="row">${row.join('')}</tr>`);
  }
  return rows.join('');
}

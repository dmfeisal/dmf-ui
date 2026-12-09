// Pure scale helpers for Chart. Charts render on the server as SVG, so nothing here runs in the browser.

export type Series = {name: string; values: number[]};

// A "nice" axis: round step and bounds that include zero, so bars always start from a baseline.
export function niceScale(values: number[], ticks = 4): {min: number; max: number; step: number; ticks: number[]} {
  let low = Math.min(0, ...values);
  let high = Math.max(0, ...values);
  if (high === low) high = low + 1;
  const raw = (high - low) / ticks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalised = raw / magnitude;
  const step = (normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 5 ? 5 : 10) * magnitude;
  low = Math.floor(low / step) * step;
  high = Math.ceil(high / step) * step;
  const list: number[] = [];
  for (let value = low; value <= high + step / 2; value += step) list.push(Number(value.toPrecision(12)));
  return {min: low, max: high, step, ticks: list};
}

export function validateSeries(labels: string[], series: Series[]): void {
  if (labels.length === 0) throw new RangeError('Chart needs at least one label.');
  if (series.length === 0) throw new RangeError('Chart needs at least one series.');
  for (const item of series) {
    if (item.values.length !== labels.length) {
      throw new RangeError(`Chart series "${item.name}" has ${item.values.length} values for ${labels.length} labels.`);
    }
    if (item.values.some(value => !Number.isFinite(value))) {
      throw new RangeError(`Chart series "${item.name}" contains a value that is not a finite number.`);
    }
  }
}

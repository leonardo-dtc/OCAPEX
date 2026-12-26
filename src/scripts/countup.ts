import { countFrame } from '../lib/countup';

/**
 * Writes one frame of a prefilled count-up into `el`: the prefix, the unreached zeros in a faint
 * span (.count__lead), then the rest. At fraction 1 it is the plain display string again.
 */
export function renderCount(el: HTMLElement, display: string, fraction: number): void {
  const { prefix, lead, rest } = countFrame(display, fraction);
  if (!lead) {
    el.textContent = prefix + rest;
    return;
  }
  const faint = el.ownerDocument.createElement('span');
  faint.className = 'count__lead';
  faint.textContent = lead;
  el.replaceChildren(prefix, faint, rest);
}

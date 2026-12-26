/**
 * One frame of a prefilled count-up (spec section 5.6). The slot holds every digit of the final
 * figure from the first frame: the digits not yet reached show as zeros (the caller renders `lead`
 * faint), so with tabular figures the slot never changes width and nothing after it moves.
 *
 * - `prefix`: the leading non-digits of the display string, such as '$' (or '').
 * - `lead`: the unreached leading zeros, with the commas between them.
 * - `rest`: everything after them, the suffix included ('+').
 *
 * prefix + lead + rest always has the length and the non-digit positions of `display`, and at
 * fraction 1 it is exactly `display`.
 */
export interface CountFrame {
  prefix: string;
  lead: string;
  rest: string;
}

const FIGURE = /^(\D*?)(\d[\d,]*)(.*)$/s;

export function countFrame(display: string, fraction: number): CountFrame {
  const m = FIGURE.exec(display);
  if (!m) return { prefix: '', lead: '', rest: display };
  const [, prefix, figure, suffix] = m;
  const digits = figure.replace(/,/g, '');
  const f = Math.min(1, Math.max(0, fraction));
  if (f === 1) return { prefix, lead: '', rest: figure + suffix };

  // The value reached so far, padded with zeros to the figure's own number of digits, then written
  // back into the figure's own layout so every comma stays where it is.
  const value = Number(digits);
  const reached = String(Math.min(value, Math.round(value * f))).padStart(digits.length, '0');
  let k = 0;
  const shown = [...figure].map((c) => (c === ',' ? c : reached[k++])).join('');

  const lead = /^[0,]*/.exec(shown)![0];
  return { prefix, lead, rest: shown.slice(lead.length) + suffix };
}

import { describe, expect, it } from 'vitest';
import { countFrame } from '../../src/lib/countup';
import { stats } from '../../src/data/stats';

// Spec section 5.6: the slot is prefilled. Every digit of the final figure is there from the first
// frame, the unreached ones as faint zeros, so nothing after the figure ever moves.
const whole = ({ prefix, lead, rest }: { prefix: string; lead: string; rest: string }) => prefix + lead + rest;

describe('countFrame', () => {
  it('always has the length and the non-digit positions of the display string', () => {
    for (const d of ['50+', '3,000+', '$13,500+', '70+', '2,000+', '100+', '25+', '300+'])
      for (let f = 0; f <= 1.0001; f += 0.01) {
        const frame = countFrame(d, f);
        expect(whole(frame).length, `${d} at ${f}`).toBe(d.length);
        expect(whole(frame).replace(/\d/g, '#'), `${d} at ${f}`).toBe(d.replace(/\d/g, '#'));
      }
  });

  it('starts as faint zeros and ends on the exact display string', () => {
    expect(countFrame('3,000+', 0)).toEqual({ prefix: '', lead: '0,000', rest: '+' });
    expect(countFrame('3,000+', 0.4)).toEqual({ prefix: '', lead: '', rest: '1,200+' });
    expect(countFrame('100+', 0.4)).toEqual({ prefix: '', lead: '0', rest: '40+' });
    expect(countFrame('$13,500+', 1)).toEqual({ prefix: '$', lead: '', rest: '13,500+' });
    expect(countFrame('$13,500+', 0)).toEqual({ prefix: '$', lead: '00,000', rest: '+' });
  });

  it('keeps the commas of the unreached zeros in the lead', () => {
    expect(countFrame('3,000+', 0.1)).toEqual({ prefix: '', lead: '0,', rest: '300+' });
    expect(countFrame('2,000+', 0.001)).toEqual({ prefix: '', lead: '0,00', rest: '2+' });
  });

  it('never passes the figure, and clamps fractions outside 0 to 1', () => {
    expect(whole(countFrame('70+', 1.5))).toBe('70+');
    expect(countFrame('70+', -1)).toEqual({ prefix: '', lead: '00', rest: '+' });
    expect(countFrame('70+', 0.999)).toEqual({ prefix: '', lead: '', rest: '70+' });
  });

  it('lands on every declared figure', () => {
    for (const s of stats) expect(whole(countFrame(s.display, 1)), s.id).toBe(s.display);
  });

  it('leaves a string with no figure alone', () => {
    expect(countFrame('none', 0.5)).toEqual({ prefix: '', lead: '', rest: 'none' });
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initLiquid } from '../../src/scripts/liquid';

let stop: () => void = () => {};
function mount({ reduce = false } = {}) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce') })) as typeof window.matchMedia;
  document.body.innerHTML = '<a class="brand" href="/"><svg><path data-liquid-back /><path data-liquid-front /></svg></a>';
  const brand = document.querySelector<HTMLElement>('.brand')!;
  stop = initLiquid(brand);
  const back = brand.querySelector('[data-liquid-back]')!;
  return {
    brand,
    back,
    front: brand.querySelector('[data-liquid-front]')!,
    /** How high the liquid stands at the name's left end: more negative is higher. */
    height: () => Number(back.getAttribute('d')?.match(/^M\S+ 100L\S+ (-?[\d.]+)/)?.[1]),
  };
}
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const point = (el: HTMLElement, type: string, pointerType = 'mouse') => el.dispatchEvent(Object.assign(new Event(type), { pointerType, clientX: 0 }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  stop();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('liquid in the header’s name (scripts/liquid.ts)', () => {
  it('fills on hover, right over the letters, and drains to nothing afterwards', async () => {
    const l = mount();
    expect(l.back.hasAttribute('d')).toBe(false);
    point(l.brand, 'pointerenter');
    await wait(250);
    const early = l.height();
    await wait(3_000);
    expect(l.height()).toBeLessThan(early);
    expect(l.height()).toBeLessThan(-740);
    expect(l.front.getAttribute('d')).not.toMatch(/NaN/);
    point(l.brand, 'pointerleave');
    await wait(4_000);
    expect(l.back.hasAttribute('d')).toBe(false);
    expect(l.front.hasAttribute('d')).toBe(false);
  });

  it('stays out of the way of touch and of reduced motion', async () => {
    const touch = mount();
    point(touch.brand, 'pointerenter', 'touch');
    await wait(500);
    expect(touch.back.hasAttribute('d')).toBe(false);
    stop();
    const still = mount({ reduce: true });
    point(still.brand, 'pointerenter');
    await wait(500);
    expect(still.back.hasAttribute('d')).toBe(false);
  });
});

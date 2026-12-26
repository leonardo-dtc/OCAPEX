// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD, initStrip } from '../../src/scripts/strip';

let see: (on: boolean) => void = () => {};
let disconnected = false;
class FakeObserver {
  constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
    see = (on) => cb([{ isIntersecting: on }]);
  }
  observe() {}
  disconnect() {
    disconnected = true;
  }
}

const WIDE = 300;
const MID = 400;
let stop: () => void = () => {};
function mount({ reduce = false, n = 6 } = {}) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce') })) as typeof window.matchMedia;
  document.body.innerHTML = `
    <section data-photos>
      <span data-mid></span>
      <div data-strip style="column-gap: 10px">${Array.from({ length: n }, (_, i) => `<figure data-photo><img alt="${i}" loading="${i ? 'lazy' : 'eager'}"></figure>`).join('')}</div>
      <button data-pause aria-pressed="false"></button>${'<button data-dot><span data-bar></span></button>'.repeat(n)}
    </section>`;
  const el = document.querySelector<HTMLElement>('[data-photos]')!;
  const photos = [...el.querySelectorAll<HTMLElement>('[data-photo]')];
  photos.forEach((p) => Object.defineProperty(p, 'offsetWidth', { value: WIDE }));
  Object.defineProperty(el.querySelector('[data-mid]')!, 'offsetLeft', { value: MID });
  stop = initStrip(el);
  const middle = (i: number) => parseFloat(photos[i]!.style.transform.replace('translate3d(', '')) + WIDE / 2;
  return {
    el, photos, middle,
    strip: el.querySelector<HTMLElement>('[data-strip]')!,
    pause: el.querySelector<HTMLElement>('[data-pause]')!,
    dots: [...el.querySelectorAll<HTMLElement>('[data-dot]')],
    lead: () => photos.findIndex((p) => p.classList.contains('is-lead')),
  };
}
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const point = (el: HTMLElement, type: string, clientX: number, clientY = 0) =>
  el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { isPrimary: true, button: 0, pointerId: 1, clientX, clientY }));

beforeEach(() => {
  vi.useFakeTimers();
  disconnected = false;
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = FakeObserver;
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the homepage’s strip of photos (scripts/strip.ts)', () => {
  it('rests the lead in the open space, with a neighbor on each side', () => {
    const s = mount();
    expect(s.lead()).toBe(0);
    expect(s.middle(0)).toBeCloseTo(MID);
    expect(s.middle(1)).toBeCloseTo(MID + 310);
    expect(s.middle(5)).toBeCloseTo(MID - 310);
    expect(s.el.hasAttribute('data-ready')).toBe(true);
  });

  it('gives each photo six seconds, glides to the next and comes round again', async () => {
    expect(HOLD).toBe(6_000);
    const s = mount();
    see(true);
    await wait(HOLD - 1);
    expect(s.lead()).toBe(0);
    await wait(1);
    expect(s.lead()).toBe(1);
    await wait(150);
    expect(s.middle(1)).toBeGreaterThan(MID + 5); // on its way, not there in one jump
    await wait(3_000);
    expect(s.middle(1)).toBeCloseTo(MID, 0);
    await wait(HOLD * 5);
    expect(s.lead()).toBe(0);
  });

  it('waits off screen and in a hidden tab', async () => {
    const s = mount();
    await wait(HOLD * 3);
    expect(s.lead()).toBe(0);
    see(true);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(HOLD * 3);
    expect(s.lead()).toBe(0);
    hidden.mockRestore();
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(HOLD);
    expect(s.lead()).toBe(1);
  });

  it('pauses and resumes from its button', async () => {
    const s = mount();
    see(true);
    s.pause.click();
    expect(s.pause.getAttribute('aria-pressed')).toBe('true');
    await wait(HOLD * 3);
    expect(s.lead()).toBe(0);
    s.pause.click();
    await wait(HOLD);
    expect(s.lead()).toBe(1);
  });

  it('stays on the photo a visitor chose, and reads it out only then', async () => {
    const s = mount();
    see(true);
    expect(s.strip.getAttribute('aria-live')).toBe('off');
    s.dots[4]!.click();
    expect(s.lead()).toBe(4);
    expect(s.dots[4]!.getAttribute('aria-current')).toBe('true');
    expect(s.photos[4]!.hasAttribute('aria-hidden')).toBe(false);
    expect(s.photos[0]!.getAttribute('aria-hidden')).toBe('true');
    expect(s.strip.getAttribute('aria-live')).toBe('polite');
    await wait(HOLD * 3);
    expect(s.lead()).toBe(4);
  });

  it('moves with the arrow keys, and to a waiting photo that is clicked', () => {
    const s = mount();
    s.dots[0]!.focus();
    s.dots[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(s.lead()).toBe(5);
    expect(document.activeElement).toBe(s.dots[5]);
    point(s.photos[0]!, 'pointerdown', 700);
    point(s.photos[0]!, 'pointerup', 702);
    expect(s.lead()).toBe(0);
  });

  it('follows a drag exactly, then settles on the photo it was thrown to', async () => {
    const s = mount();
    see(true);
    point(s.strip, 'pointerdown', 500);
    point(s.strip, 'pointermove', 480);
    point(s.strip, 'pointermove', 380);
    expect(s.middle(0)).toBeCloseTo(MID - 100);
    await wait(100);
    point(s.strip, 'pointermove', 300);
    point(s.strip, 'pointerup', 300);
    expect(s.lead()).toBe(1);
    await wait(2_000);
    expect(s.middle(1)).toBeCloseTo(MID, 0);
  });

  it('leaves an up or down scroll alone', () => {
    const s = mount();
    point(s.strip, 'pointerdown', 500, 100);
    point(s.strip, 'pointermove', 485, 300);
    expect(s.middle(0)).toBeCloseTo(MID);
    point(s.strip, 'pointercancel', 485, 300);
    expect(s.lead()).toBe(0);
  });

  it('never moves by itself with reduced motion, and changes photo without the glide', async () => {
    const s = mount({ reduce: true });
    see(true);
    expect(s.pause.getAttribute('aria-pressed')).toBe('true');
    await wait(HOLD * 3);
    expect(s.lead()).toBe(0);
    s.dots[2]!.click();
    expect(s.middle(2)).toBeCloseTo(MID);
  });

  it('loads the lead’s neighbors, not the whole strip', () => {
    const s = mount();
    const eager = s.photos.map((p) => p.querySelector('img')!).map((i) => i.loading === 'eager' || i.getAttribute('loading') === 'eager');
    expect(eager).toEqual([true, true, true, false, false, true]);
  });

  it('cleans up after itself', async () => {
    const s = mount();
    see(true);
    stop();
    await wait(HOLD * 3);
    expect(s.lead()).toBe(-1);
    expect(s.photos[0]!.style.transform).toBe('');
    expect(disconnected).toBe(true);
  });
});

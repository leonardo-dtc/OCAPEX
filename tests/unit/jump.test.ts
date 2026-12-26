// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initJumps } from '../../src/scripts/jump';

const root = document.documentElement;
let stop = () => {};
const start = ({ reduce = false } = {}) => {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce') })) as typeof window.matchMedia;
  document.body.innerHTML = `
    <a class="skip-link" href="#there">Skip</a><a id="in" href="#there"><span>In page</span></a>
    <a id="other" href="/impact.html#there">Other page</a><a id="top" href="#">Top</a><section id="there"></section>`;
  // jsdom goes to a hash by itself; what is tested here is only whether the trip is asked to be smooth.
  stop = initJumps(document);
};
const click = (selector: string, init: MouseEventInit = {}) =>
  document.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
const gliding = () => root.dataset.gliding !== undefined;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  stop();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('links to a place on the same page (scripts/jump.ts)', () => {
  it('scroll there smoothly, and only for that trip', () => {
    start();
    click('#in span');
    expect(gliding()).toBe(true);
    document.dispatchEvent(new Event('scrollend'));
    expect(gliding()).toBe(false);
  });

  it('let go after a while when nothing had to move', () => {
    start();
    click('#in');
    vi.advanceTimersByTime(3000);
    expect(gliding()).toBe(false);
  });

  it('leave the skip link, other pages, an empty hash and new-tab clicks alone', () => {
    start();
    click('.skip-link');
    click('#other');
    click('#top');
    click('#in', { metaKey: true });
    expect(gliding()).toBe(false);
  });

  it('jump at once with reduced motion', () => {
    start({ reduce: true });
    click('#in');
    expect(gliding()).toBe(false);
  });
});

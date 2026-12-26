// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initSprout } from '../../src/scripts/sprout';

let seen: (visible: boolean) => void;
const disconnect = vi.fn();
let stop: () => void = () => {};

function mount({ reduce = false } = {}) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce') })) as typeof window.matchMedia;
  document.body.innerHTML = '<p>From this question, OCAPEX was born.<svg class="essay__mark"><g></g></svg></p>';
  const mark = document.querySelector<SVGElement>('.essay__mark')!;
  stop = initSprout(mark);
  return mark;
}

beforeEach(() => {
  disconnect.mockClear();
  window.IntersectionObserver = class {
    constructor(run: IntersectionObserverCallback) {
      seen = (isIntersecting) => run([{ isIntersecting }] as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
    }
    observe() {}
    disconnect = disconnect;
  } as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  stop();
  document.body.innerHTML = '';
});

describe('the logo that comes in after "OCAPEX was born." (scripts/sprout.ts)', () => {
  it('waits until it is in view, then comes in once', () => {
    const mark = mount();
    expect(mark.dataset.sprout).toBe('seed');
    seen(false);
    expect(mark.dataset.sprout).toBe('seed');
    seen(true);
    expect(mark.dataset.sprout).toBe('grow');
    expect(disconnect).toHaveBeenCalled();
  });

  it('is simply there with reduced motion', () => {
    expect(mount({ reduce: true }).dataset.sprout).toBeUndefined();
  });

  it('leaves the logo as it was when stopped', () => {
    const mark = mount();
    stop();
    expect(mark.dataset.sprout).toBeUndefined();
  });
});

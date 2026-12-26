/**
 * Motion core. Content is always in the HTML; any hidden "from" state is applied by GSAP at
 * runtime, and only when shouldAnimate() is true. gsap is imported in exactly one place
 * (deps.loadGsap) so reduced-motion and Save-Data visitors never download it.
 *
 * Reveals fade by opacity only, never visibility, so content waiting below the fold stays in the
 * tab order and the accessibility tree. Focusing anything inside a waiting reveal finishes it.
 */

import { renderCount } from './countup';

type NetworkInfoNavigator = Navigator & { connection?: { saveData?: boolean } };

export function shouldAnimate(win: Pick<Window, 'matchMedia' | 'navigator'>): boolean {
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if ((win.navigator as NetworkInfoNavigator).connection?.saveData) return false;
  return true;
}

export const deps = {
  loadGsap: async () => {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
    return { gsap, ScrollTrigger };
  },
};

/**
 * Headless captures (?capture in the address) run on virtual time with few frames, and GSAP's lag
 * smoothing would hold every scrubbed scene back. Turned off only for them.
 */
export function settleForCapture(gsap: { ticker: { lagSmoothing: (threshold: number) => void } }, win: Window): void {
  if (new URLSearchParams(win.location.search).has('capture')) gsap.ticker.lagSmoothing(0);
}

/**
 * Every trigger on the page is measured once. When the page's height changes later (web fonts,
 * the essay's layout, the story's pin, an opened list), re-measure them all, once it settles.
 */
let watching = false;
export function watchPageHeight(doc: Document, refresh: () => void): void {
  const win = doc.defaultView;
  if (watching || !win || typeof win.ResizeObserver !== 'function') return;
  watching = true;
  let last = doc.documentElement.scrollHeight;
  let timer = 0;
  new win.ResizeObserver(() => {
    const h = doc.documentElement.scrollHeight;
    if (Math.abs(h - last) < 2) return;
    last = h;
    win.clearTimeout(timer);
    timer = win.setTimeout(() => {
      refresh();
      last = doc.documentElement.scrollHeight;
    }, 150);
  }).observe(doc.body);
}

const DURATION = 0.65;
const EASE = 'expo.out';
const RISE = 16;
const STAGGER = 0.07;
const START = 'top 85%';
const COUNT_DURATION = 1.1;

export async function initMotion(doc: Document): Promise<void> {
  let loaded: { set: (targets: unknown, vars: object) => unknown } | undefined;
  let mm: { revert: () => void } | undefined;
  try {
    const win = doc.defaultView;
    if (!win || !shouldAnimate(win)) return;

    const { gsap, ScrollTrigger } = await deps.loadGsap();
    loaded = gsap;
    gsap.registerPlugin(ScrollTrigger);
    watchPageHeight(doc, () => ScrollTrigger.refresh());

    const m = gsap.matchMedia();
    mm = m;
    m.add('(prefers-reduced-motion: no-preference)', () => {
      const groups = Array.from(doc.querySelectorAll<HTMLElement>('[data-reveal-group]'));
      const inGroup = (el: Element) => groups.some((g) => g.contains(el) && g !== el);
      // Each reveal's tween with the elements it fades, so focus inside one can finish it.
      const reveals: Array<{ els: Element[]; tween: { progress: (value: number) => unknown } }> = [];

      doc.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        if (inGroup(el)) return;
        const tween = gsap.from(el, {
          y: RISE,
          opacity: 0,
          duration: DURATION,
          ease: EASE,
          scrollTrigger: { trigger: el, start: START, once: true },
        });
        reveals.push({ els: [el], tween });
      });

      groups.forEach((group) => {
        const els = Array.from(group.children);
        const tween = gsap.from(els, {
          y: RISE,
          opacity: 0,
          duration: DURATION,
          ease: EASE,
          stagger: STAGGER,
          scrollTrigger: { trigger: group, start: START, once: true },
        });
        reveals.push({ els, tween });
      });

      // A keyboard or screen reader visitor who lands inside a reveal sees it whole, at once.
      const onFocus = (event: FocusEvent) => {
        const target = event.target as Node | null;
        if (!target || typeof target.nodeType !== 'number') return;
        for (const { els, tween } of reveals) if (els.some((el) => el.contains(target))) tween.progress(1);
      };
      doc.addEventListener('focusin', onFocus);

      // Count-ups are prefilled (spec section 5.6): from the moment motion runs, every digit of the
      // figure is there, the unreached ones as faint zeros, so the line never moves while it counts.
      const counters: Array<[HTMLElement, string]> = [];
      doc.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
        const display = el.textContent ?? '';
        if (!/\d/.test(display)) return;
        const state = { f: 0 };
        gsap.to(state, {
          f: 1,
          duration: COUNT_DURATION,
          ease: 'power2.out',
          onUpdate: () => renderCount(el, display, state.f),
          onComplete: () => {
            el.textContent = display;
          },
          scrollTrigger: { trigger: el, start: START, once: true },
        });
        // Armed only once its tween exists, so a failure never leaves a figure at zero.
        counters.push([el, display]);
        renderCount(el, display, 0);
      });

      // Runs when the context reverts (e.g. reduced motion toggled mid-count).
      return () => {
        doc.removeEventListener('focusin', onFocus);
        counters.forEach(([el, text]) => (el.textContent = text));
      };
    });
  } catch (error) {
    console.warn('[motion] disabled:', error);
    // Only clean up if gsap actually loaded; if the load failed nothing was touched.
    if (loaded) {
      try {
        mm?.revert();
        const targets = doc.querySelectorAll(
          '[data-reveal], [data-reveal-group] > *',
        );
        loaded.set(targets, { clearProps: 'opacity,visibility,transform' });
      } catch {
        /* ignore */
      }
    }
  }
}

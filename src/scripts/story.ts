import { deps, settleForCapture, shouldAnimate } from './motion';

/**
 * How OCAPEX began (spec section 5.3, 11's story scene). The HTML is the finished
 * scene; this only adds motion on top, and only when shouldAnimate.
 *
 * From 800px the section pins for 130% of the viewport and Leo is read line by line: a pencil
 * underlines what he saw, the second sentence inks in, the photo from after a concert lands on his
 * portrait, the highlighter runs along his question, and the last sentence answers it. Scrubbed, so
 * it undoes itself on the way back up. Under 800px nothing pins: the sentences ink in as they pass.
 * Opacity only, so every word stays in the accessibility tree.
 */

const WIDE = '(prefers-reduced-motion: no-preference) and (min-width: 800px)';
const NARROW = '(prefers-reduced-motion: no-preference) and (max-width: 799.98px)';
/** Sentences not read yet wait at this opacity. */
const DIM = 0.18;

export function initStory(section: HTMLElement): void {
  const win = section.ownerDocument.defaultView;
  if (!win || !shouldAnimate(win)) return;
  void run(section);
}

async function run(section: HTMLElement): Promise<void> {
  let mm: { revert: () => void } | undefined;
  try {
    const { gsap, ScrollTrigger } = await deps.loadGsap();
    gsap.registerPlugin(ScrollTrigger);
    settleForCapture(gsap, section.ownerDocument.defaultView!);
    const $ = <T extends Element = HTMLElement>(s: string) => section.querySelector<T & HTMLElement>(s);
    const S = (k: number) => $(`.story__s[data-s="${k}"]`);
    const [ul1, ul2] = Array.from(section.querySelectorAll<HTMLElement>('.story__ul'));
    const hl = $('.story__hl');
    const by = $('.story__by');
    const print = $('.story__after');
    const later = [S(2), S(3), S(4)].filter(Boolean);

    const m = gsap.matchMedia();
    mm = m;
    m.add(WIDE, () => {
      section.classList.add('is-pinned');
      gsap.set(later, { opacity: DIM });
      gsap.set([ul1, ul2], { '--ul': '0%' });
      gsap.set(hl, { '--hl': '0%' });
      gsap.set(by, { opacity: 0 });
      gsap.set(print, { opacity: 0, x: 70, rotation: 10 });
      gsap
        .timeline({
          defaults: { ease: 'none' },
          // The pin adds 130% of the viewport above everything after it, so it is measured first
          // (refreshPriority), whatever order the page's other scripts created their triggers in.
          scrollTrigger: { trigger: section, start: 'top top', end: '+=130%', pin: true, scrub: 0.5, anticipatePin: 1, refreshPriority: 1 },
        })
        .to(ul1, { '--ul': '100%', duration: 0.7 }, 0.3)
        .to(S(2), { opacity: 1, duration: 0.6 }, 1.6)
        .to(ul2, { '--ul': '100%', duration: 0.7 }, 2.0)
        .to(print, { opacity: 1, x: 0, rotation: 1.3, duration: 1, ease: 'power2.out' }, 2.1)
        .to(S(3), { opacity: 1, duration: 0.5 }, 3.6)
        .to(hl, { '--hl': '100%', duration: 1.7 }, 3.9)
        .to(S(4), { opacity: 1, duration: 0.5 }, 6.0)
        .to(by, { opacity: 1, duration: 0.45 }, 6.4)
        .to({}, { duration: 0.6 });
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      return () => section.classList.remove('is-pinned');
    });
    m.add(NARROW, () => {
      later.forEach((s) =>
        gsap.from(s, { opacity: DIM, ease: 'none', scrollTrigger: { trigger: s, start: 'top 82%', end: 'top 58%', scrub: true } }),
      );
      [ul1, ul2].forEach((u) =>
        gsap.from(u, { '--ul': '0%', ease: 'none', scrollTrigger: { trigger: u, start: 'top 75%', end: 'top 55%', scrub: true } }),
      );
      gsap.from(hl, { '--hl': '0%', ease: 'none', scrollTrigger: { trigger: hl, start: 'top 72%', end: 'bottom 50%', scrub: true } });
    });
    // Web fonts change the quote's height, and with it the pin's length.
    section.ownerDocument.fonts?.ready.then(() => ScrollTrigger.refresh());
  } catch (error) {
    console.warn('[story] disabled:', error);
    try {
      mm?.revert();
    } catch {
      /* ignore */
    }
    section.classList.remove('is-pinned');
  }
}

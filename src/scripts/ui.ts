import { initGlide, initGlow } from './glide';
import { initJumps } from './jump';
import { initSelect } from './select';
import { initShelf } from './shelf';
import { initTabs } from './tabs';

/**
 * The controls every page shares, started once from the layout. Tabs come before the highlights, so
 * a highlight measures what is on screen; one part failing never stops the others.
 */
export function initUi(doc: Document): void {
  const each = (selector: string, init: (el: HTMLElement) => unknown) =>
    doc.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      try {
        init(el);
      } catch (error) {
        console.warn(`[ui] ${selector} left as it is:`, error);
      }
    });
  each('select', (el) => initSelect(el as HTMLSelectElement));
  each('[data-tabs]', initTabs);
  each('[data-shelf]', initShelf);
  each('.seg', initGlide);
  each('[data-glow]', initGlow);
  initJumps(doc);
}

import { shouldAnimate } from './motion';

/**
 * A link to a place on the same page scrolls there, briefly, so you see where you are going. The
 * browser does the scrolling (and the address, the Back button and the focus, as for any link): this
 * only asks it to be smooth for that one trip (html[data-gliding], global.css). Everything else that
 * moves the page, and the skip link, stays immediate. Returns a cleanup function.
 */
const LONGEST = 2500; // in case nothing had to move, or the browser never says it stopped

export function initJumps(doc: Document): () => void {
  const win = doc.defaultView!;
  const root = doc.documentElement;
  let timer = 0;
  const rest = () => {
    win.clearTimeout(timer);
    delete root.dataset.gliding;
  };
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href*="#"]:not(.skip-link, [target])');
    if (!a || a.hash.length < 2 || a.origin !== win.location.origin || a.pathname !== win.location.pathname) return;
    if (!shouldAnimate(win)) return;
    win.clearTimeout(timer);
    root.dataset.gliding = '';
    timer = win.setTimeout(rest, LONGEST);
  };
  doc.addEventListener('click', onClick);
  doc.addEventListener('scrollend', rest);
  return () => {
    rest();
    doc.removeEventListener('click', onClick);
    doc.removeEventListener('scrollend', rest);
  };
}

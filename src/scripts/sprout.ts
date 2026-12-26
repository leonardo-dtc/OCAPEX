import { shouldAnimate } from './motion';

/**
 * The logo after "OCAPEX was born." comes in the first time it is read: the note, then the circle
 * around it (transitions in our-story.astro, by [data-sprout]). It happens once and answers to
 * nothing else. Without the script, with reduced motion or Save-Data, it is simply there.
 * Returns a cleanup function.
 */
export function initSprout(mark: SVGElement): () => void {
  const win = mark.ownerDocument.defaultView ?? window;
  if (!shouldAnimate(win) || typeof win.IntersectionObserver !== 'function') return () => {};
  const watch = new win.IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      mark.dataset.sprout = 'grow';
    },
    { rootMargin: '0px 0px -20% 0px' }, // well inside the window, where the eye is
  );
  mark.dataset.sprout = 'seed';
  watch.observe(mark);
  return () => {
    watch.disconnect();
    delete mark.dataset.sprout;
  };
}

/**
 * A shelf (components/Shelf.astro): a row that scrolls sideways, by touch, trackpad or keyboard on
 * its own. This adds the arrow buttons and the small track that shows how far along it is; both stay
 * away while everything fits. Returns a cleanup function.
 */
export function initShelf(root: HTMLElement): () => void {
  const win = root.ownerDocument.defaultView!;
  const row = root.querySelector<HTMLElement>('[data-row]');
  const prev = root.querySelector<HTMLButtonElement>('[data-prev]');
  const next = root.querySelector<HTMLButtonElement>('[data-next]');
  const track = root.querySelector<HTMLElement>('[data-track]');
  if (!row || !prev || !next) return () => {};
  let raf = 0;

  const update = (): void => {
    raf = 0;
    const over = row.scrollWidth - row.clientWidth;
    root.toggleAttribute('data-over', over > 4);
    if (over <= 4) return;
    prev.disabled = row.scrollLeft < 4;
    next.disabled = row.scrollLeft > over - 4;
    if (track) {
      const share = row.clientWidth / row.scrollWidth;
      track.style.setProperty('--size', share.toFixed(4));
      track.style.setProperty('--at', Math.min(1, Math.max(0, row.scrollLeft / over)).toFixed(4));
    }
  };
  const onScroll = () => {
    raf ||= win.requestAnimationFrame(update);
  };
  const by = (dir: number) => {
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' });
  };
  const onPrev = () => by(-1);
  const onNext = () => by(1);

  row.addEventListener('scroll', onScroll, { passive: true });
  prev.addEventListener('click', onPrev);
  next.addEventListener('click', onNext);
  const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
  sized?.observe(row);
  update();

  return () => {
    win.cancelAnimationFrame(raf);
    sized?.disconnect();
    row.removeEventListener('scroll', onScroll);
    prev.removeEventListener('click', onPrev);
    next.removeEventListener('click', onNext);
  };
}

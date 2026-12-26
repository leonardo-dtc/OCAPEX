/**
 * Our Story's timeline: the years above it are buttons. One takes you to where that year starts on the
 * line, and as you scroll along the line the highlight keeps to the year in view. Without the script
 * the buttons stay hidden and the line scrolls on its own. Returns a cleanup function.
 */
export function initTimeline(root: HTMLElement): () => void {
  const win = root.ownerDocument.defaultView!;
  const years = root.querySelector<HTMLElement>('[data-timeline-years]');
  const row = root.querySelector<HTMLElement>('[data-row]');
  if (!years || !row) return () => {};
  const buttons = [...years.querySelectorAll<HTMLButtonElement>('button[data-year]')];
  const starts = buttons.map((b) => row.querySelector<HTMLElement>(`[data-year="${b.dataset.year}"]`)!);
  const items = [...row.children] as HTMLElement[];
  if (starts.some((s) => !s) || !items.length) return () => {};
  let raf = 0;
  /** A year just asked for keeps the highlight while the line is on its way there. */
  let going = -1;

  const press = (i: number) => buttons.forEach((b, k) => {
    const on = String(k === i);
    if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
  });
  const startOf = (i: number) => Math.min(starts[i].offsetLeft - items[0].offsetLeft, row.scrollWidth - row.clientWidth);
  const update = (): void => {
    raf = 0;
    if (going >= 0 && Math.abs(row.scrollLeft - startOf(going)) > 3) return;
    if (going >= 0) return void (going = -1);
    if (row.scrollLeft >= row.scrollWidth - row.clientWidth - 4 && row.scrollWidth > row.clientWidth) return press(buttons.length - 1);
    const at = row.scrollLeft + items[0].offsetLeft + row.clientWidth * 0.2;
    press(Math.max(0, starts.findLastIndex((s) => s.offsetLeft <= at)));
  };
  const onScroll = () => {
    raf ||= win.requestAnimationFrame(update);
  };
  const take = () => (going = -1);
  const onClick = (e: MouseEvent) => {
    const i = buttons.findIndex((b) => b.contains(e.target as Node));
    if (i < 0) return;
    going = i;
    press(i);
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left: startOf(i), behavior: still ? 'auto' : 'smooth' });
  };

  years.hidden = false;
  years.addEventListener('click', onClick);
  row.addEventListener('scroll', onScroll, { passive: true });
  row.addEventListener('wheel', take, { passive: true });
  row.addEventListener('pointerdown', take, { passive: true });
  return () => {
    win.cancelAnimationFrame(raf);
    years.hidden = true;
    years.removeEventListener('click', onClick);
    row.removeEventListener('scroll', onScroll);
    row.removeEventListener('wheel', take);
    row.removeEventListener('pointerdown', take);
  };
}

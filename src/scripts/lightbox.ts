import { shouldAnimate } from './motion';

/** Everything behind the open viewer: out of reach for the keyboard and screen readers. */
function setPageInert(root: Document, inert: boolean): void {
  root
    .querySelectorAll<HTMLElement>('header.site-header, main, footer.site-footer')
    .forEach((el) => {
      el.inert = inert;
    });
}

const OPEN = { duration: 320, easing: 'cubic-bezier(.16, 1, .3, 1)' };
const CLOSE = { duration: 220, easing: 'cubic-bezier(.3, 0, .2, 1)' };
const SETTLE = { duration: 200, easing: 'cubic-bezier(.16, 1, .3, 1)' };
/** How far a finger has to carry a photo, in px, before it gives way to the next one. */
const SWIPE = 48;

/**
 * Where the large photo has to be, and how it has to be cropped, to lie exactly over its thumbnail:
 * the thumbnail shows the middle of the photo (object-fit: cover), so scale the photo to cover it,
 * line up the centers, and clip off what the thumbnail leaves out.
 */
export function overThumb(photo: DOMRect, thumb: DOMRect): { transform: string; clipPath: string } {
  const scale = Math.max(thumb.width / photo.width, thumb.height / photo.height);
  const dx = thumb.left + thumb.width / 2 - (photo.left + photo.width / 2);
  const dy = thumb.top + thumb.height / 2 - (photo.top + photo.height / 2);
  const x = Math.max(0, (photo.width - thumb.width / scale) / 2);
  const y = Math.max(0, (photo.height - thumb.height / scale) / 2);
  return { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, clipPath: `inset(${y}px ${x}px)` };
}

/**
 * The photo viewer. A photo grows out of its thumbnail and goes back into it, so it is always clear
 * which one is open. The page is released (focus, scrolling, inert) the moment the viewer closes,
 * without waiting for the photo to land. With reduced motion it opens and closes at once.
 */
export function initLightbox(root: Document): void {
  const box = root.getElementById('lightbox');
  const closeBtn = root.getElementById('lightboxClose') as HTMLButtonElement | null;
  const prevBtn = root.getElementById('lightboxPrev') as HTMLButtonElement | null;
  const nextBtn = root.getElementById('lightboxNext') as HTMLButtonElement | null;
  const imageEl = root.getElementById('lightboxImage') as HTMLImageElement | null;
  const captionEl = root.getElementById('lightboxCaption');
  const countEl = root.getElementById('lightboxCount');
  const thumbs = Array.from(root.querySelectorAll<HTMLElement>('.photo-thumb[data-full]'));
  if (!box || !closeBtn || !prevBtn || !nextBtn || !imageEl || !captionEl || !thumbs.length) return;

  const win = root.defaultView ?? window;
  let lastFocused: HTMLElement | null = null;
  let group: HTMLElement[] = [];
  let index = -1;
  let isOpen = false;
  let land: (() => void) | null = null; // ends the flight that is under way

  function render(): void {
    const t = group[index];
    if (!t) return;
    const { full = '', caption = '', width, height } = t.dataset;
    if (width && height) {
      imageEl!.style.setProperty('--ratio', String(Number(width) / Number(height)));
      imageEl!.style.setProperty('--natural', `${width}px`);
    }
    // Drop the last photo at once, or it would stay, stretched, until this one has loaded.
    imageEl!.removeAttribute('src');
    const small = t.querySelector('img')?.currentSrc;
    imageEl!.style.backgroundImage = small ? `url("${small}")` : '';
    imageEl!.src = full;
    imageEl!.alt = caption;
    captionEl!.textContent = caption;
    // Single-photo groups: no arrows at all, rather than a no-op wraparound.
    const multi = group.length > 1;
    prevBtn!.hidden = !multi;
    nextBtn!.hidden = !multi;
    if (countEl) countEl.textContent = multi ? `${index + 1} of ${group.length}` : '';
    // The photos on either side are fetched now, so moving to one never waits.
    if (multi) for (const d of [1, -1]) new win.Image().src = beside(d).dataset.full ?? '';
  }

  const beside = (d: number) => group[(index + d + group.length) % group.length];

  /** The current photo's thumbnail, if any of it is on screen to grow from or land on. */
  function thumbOnScreen(): { img: HTMLElement; rect: DOMRect } | null {
    const img = group[index]?.querySelector<HTMLElement>('img');
    const rect = img?.getBoundingClientRect();
    if (!img || !rect?.width || !rect.height) return null;
    const seen = rect.bottom > 0 && rect.right > 0 && rect.top < win.innerHeight && rect.left < win.innerWidth;
    return seen ? { img, rect } : null;
  }

  const pick = (el: Element) => {
    const { transform, clipPath } = win.getComputedStyle(el);
    return { transform, clipPath };
  };

  /** Flies the photo between its thumbnail and its place in the viewer; `then` runs when it lands. */
  function fly(way: 'open' | 'close', then: () => void): void {
    // Closed while still opening: go back from wherever the photo and the backdrop are now.
    const midway = land ? { photo: pick(imageEl!), backdrop: win.getComputedStyle(box!).backgroundColor } : null;
    land?.();
    if (typeof box!.animate !== 'function' || !shouldAnimate(win)) return then();
    const timing = way === 'open' ? OPEN : CLOSE;
    const play = (el: Element, away: Keyframe, home: Keyframe) =>
      el.animate(way === 'open' ? [away, home] : [home, away], { ...timing, fill: 'both' });

    const thumb = thumbOnScreen();
    const flights = [
      play(box!, { backgroundColor: 'rgb(18 13 9 / 0)' }, { backgroundColor: midway?.backdrop ?? 'rgb(18 13 9 / 0.94)' }),
      ...[closeBtn!, prevBtn!, nextBtn!, captionEl!, ...(countEl ? [countEl] : [])].map((el) => play(el, { opacity: 0 }, { opacity: 1 })),
      thumb
        ? play(imageEl!, overThumb(imageEl!.getBoundingClientRect(), thumb.rect), midway?.photo ?? { transform: 'none', clipPath: 'inset(0px 0px)' })
        : play(imageEl!, { opacity: 0 }, { opacity: 1 }),
    ];
    // The thumbnail's place stays empty while its photo is in the air.
    if (thumb) thumb.img.style.visibility = 'hidden';
    const done = () => {
      if (land !== done) return;
      land = null;
      if (thumb) thumb.img.style.visibility = '';
      then();
      flights.forEach((f) => f.cancel());
    };
    land = done;
    flights[flights.length - 1].onfinish = done;
  }

  function open(t: HTMLElement): void {
    land?.();
    lastFocused = root.activeElement as HTMLElement | null;
    const g = t.dataset.group;
    group = thumbs.filter((x) => x.dataset.group === g);
    index = group.indexOf(t);
    isOpen = true;
    render();
    box!.inert = false;
    box!.hidden = false;
    box!.classList.add('is-open');
    root.body.style.overflow = 'hidden';
    setPageInert(root, true);
    closeBtn!.focus();
    fly('open', () => {});
  }

  function close(): void {
    isOpen = false;
    root.body.style.overflow = '';
    setPageInert(root, false);
    lastFocused?.focus();
    box!.inert = true;
    fly('close', () => {
      box!.hidden = true;
      box!.classList.remove('is-open');
    });
  }

  const step = (d: number) => {
    if (group.length < 2) return;
    land?.();
    index = (index + d + group.length) % group.length;
    render();
  };

  thumbs.forEach((t) => t.addEventListener('click', () => open(t)));
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  box.addEventListener('click', (e) => {
    if (e.target === box) close();
  });

  // On a touch screen the photo follows the finger, and past SWIPE the next one takes its place from
  // the side it was pulled from. A second finger, or a zoomed page, leaves the gesture to the browser.
  let from: { x: number; y: number } | null = null;
  let pulled = 0;
  const settle = (x: number, faded = false) => {
    imageEl.style.translate = '';
    pulled = 0;
    if (!x || typeof imageEl.animate !== 'function' || !shouldAnimate(win)) return;
    imageEl.animate([{ translate: `${x}px`, ...(faded && { opacity: 0.3 }) }, { translate: '0px', ...(faded && { opacity: 1 }) }], SETTLE);
  };
  box.addEventListener('touchstart', (e) => {
    const zoomed = (win.visualViewport?.scale ?? 1) > 1.01;
    if (pulled) settle(pulled);
    from = e.touches.length === 1 && !zoomed && group.length > 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!from) return;
    const dx = e.touches[0].clientX - from.x;
    const dy = e.touches[0].clientY - from.y;
    if (!pulled && Math.abs(dx) < Math.max(8, Math.abs(dy))) return;
    land?.();
    pulled = dx;
    imageEl.style.translate = `${dx}px`;
  }, { passive: true });
  box.addEventListener('touchend', () => {
    from = null;
    if (!pulled) return;
    const x = pulled;
    if (Math.abs(x) < SWIPE) return settle(x);
    step(x < 0 ? 1 : -1);
    settle(x < 0 ? 64 : -64, true);
  });
  box.addEventListener('touchcancel', () => {
    from = null;
    if (pulled) settle(pulled);
  });

  imageEl.addEventListener('load', () => {
    imageEl.style.backgroundImage = '';
  });

  root.addEventListener('keydown', (e: KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Tab') {
      const focusable = [closeBtn, prevBtn, nextBtn].filter((b): b is HTMLButtonElement => !!b && !b.hidden);
      const i = focusable.indexOf(root.activeElement as HTMLButtonElement);
      e.preventDefault();
      const next = e.shiftKey ? (i <= 0 ? focusable.length - 1 : i - 1) : (i + 1) % focusable.length;
      focusable[next].focus();
    }
  });
}

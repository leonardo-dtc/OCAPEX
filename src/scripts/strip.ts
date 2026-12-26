import { shouldAnimate } from './motion';

/** How long each photo is the one in the open space before the strip moves on: six seconds. */
export const HOLD = 6_000;
/** How quickly the strip settles (a critically damped spring, in radians a second): unhurried by itself, prompt by hand. */
const OWN = 4.6;
const HAND = 9;
/** A press that moves less than this is a click, not a drag. */
const SLIP = 8;

/**
 * The homepage's strip of photos, full height and edge to edge: one of them, the lead, rests in the
 * open space beside the card ([data-mid] marks its middle, so the layout stays in CSS), and every
 * HOLD ms the strip glides on by one, round and round.
 *
 * It moves by itself only on screen, in a visible tab and when motion is welcome (no reduced motion,
 * no Save-Data). There is a pause button (WCAG 2.2.2), and moving it by hand (a dot, a drag, an arrow
 * key, a click on a waiting photo) stops it, so it never leaves the photo a visitor chose. It follows
 * a finger exactly, can be caught in mid-glide, and lets go at the finger's own speed.
 * The button's label stays "Pause photos"; aria-pressed="true" means paused.
 * Returns a cleanup function.
 */
export function initStrip(el: HTMLElement): () => void {
  const doc = el.ownerDocument;
  const win = doc.defaultView ?? window;
  const strip = el.querySelector<HTMLElement>('[data-strip]');
  const middle = el.querySelector<HTMLElement>('[data-mid]');
  const pause = el.querySelector<HTMLButtonElement>('[data-pause]');
  const photos = [...el.querySelectorAll<HTMLElement>('[data-photo]')];
  const dots = [...el.querySelectorAll<HTMLButtonElement>('[data-dot]')];
  if (!strip || !middle || !pause || photos.length < 2 || dots.length !== photos.length) return () => {};

  const n = photos.length;
  const moves = shouldAnimate(win);
  let lead = 0;
  let paused = !moves;
  let onScreen = false;
  let timer = 0;
  let bar: Animation | undefined;

  // Where things are, in px along the strip.
  let widths: number[] = [];
  let centers: number[] = [];
  let total = 0;
  let mid = 0;
  let pos = 0; // the point of the strip that lies at `mid`
  let speed = 0; // px a second
  let goal = 0;
  let pull = OWN;
  let frame = 0;
  let then = 0;

  /** The shortest way round from one point of the strip to another. */
  const way = (d: number) => (total ? d - total * Math.round(d / total) : 0);

  const place = () => {
    photos.forEach((p, i) => {
      p.style.transform = `translate3d(${(mid + way(centers[i]! - pos) - widths[i]! / 2).toFixed(2)}px, 0, 0)`;
    });
  };

  const measure = () => {
    const gap = parseFloat(win.getComputedStyle(strip).columnGap) || 0;
    widths = photos.map((p) => p.offsetWidth);
    let x = 0;
    centers = widths.map((w) => { const c = x + w / 2; x += w + gap; return c; });
    total = x;
    mid = middle.offsetLeft;
    win.cancelAnimationFrame(frame);
    frame = 0;
    speed = 0;
    pos = goal = centers[lead]!;
    place();
  };

  const tick = (now: number) => {
    const t = Math.min((now - then) / 1000, 0.05);
    then = now;
    const a = pos - goal;
    const b = speed + pull * a;
    const fade = Math.exp(-pull * t);
    pos = goal + (a + b * t) * fade;
    speed = (b - pull * (a + b * t)) * fade;
    if (Math.abs(pos - goal) < 0.3 && Math.abs(speed) < 4) {
      pos = goal;
      speed = 0;
      frame = 0;
    } else frame = win.requestAnimationFrame(tick);
    place();
  };
  const run = () => {
    if (frame) return;
    then = win.performance.now();
    frame = win.requestAnimationFrame(tick);
  };

  const load = (i: number) => { const img = photos[(i + n) % n]!.querySelector('img'); if (img && img.loading !== 'eager') img.loading = 'eager'; };

  const mark = () => {
    photos.forEach((p, i) => {
      p.classList.toggle('is-lead', i === lead);
      if (i === lead) p.removeAttribute('aria-hidden');
      else p.setAttribute('aria-hidden', 'true');
    });
    dots.forEach((d, i) => (i === lead ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    [-1, 0, 1, 2].forEach((k) => load(lead + k));
  };

  const go = (i: number, hand = false) => {
    lead = (i + n) % n;
    pull = hand ? HAND : OWN;
    goal = pos + way(centers[lead]! - pos);
    mark();
    if (moves) run();
    else {
      pos = goal;
      place();
      photos[lead]!.animate?.([{ opacity: 0.2 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }
    schedule();
  };

  /** Starts the lead's six seconds, shown as its dot filling up, or stops the clock. */
  function schedule() {
    win.clearTimeout(timer);
    bar?.cancel();
    bar = undefined;
    const going = !paused && onScreen && !doc.hidden && !drag;
    el.toggleAttribute('data-going', going);
    if (!going) return;
    bar = dots[lead]!.querySelector('[data-bar]')?.animate?.([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: HOLD, easing: 'linear', fill: 'both' });
    timer = win.setTimeout(() => go(lead + 1), HOLD);
  }

  const setPaused = (on: boolean) => {
    paused = on;
    pause.setAttribute('aria-pressed', String(on));
    // Read out only the photos a visitor asks for.
    strip.setAttribute('aria-live', on ? 'polite' : 'off');
    schedule();
  };
  const byHand = (i: number) => {
    setPaused(true);
    go(i, true);
  };

  // ---- a finger or the mouse on the strip
  let drag: { id: number; x: number; y: number; from: number; on: boolean; trail: { x: number; t: number }[] } | undefined;
  const onDown = (ev: PointerEvent) => {
    if (!ev.isPrimary || ev.button > 0) return;
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, from: pos, on: false, trail: [{ x: ev.clientX, t: ev.timeStamp }] };
  };
  const onMove = (ev: PointerEvent) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < SLIP || Math.abs(dx) < Math.abs(ev.clientY - drag.y)) return;
      // Caught where it is now, even in mid-glide.
      drag.on = true;
      drag.x = ev.clientX;
      drag.from = pos;
      win.cancelAnimationFrame(frame);
      frame = 0;
      strip.setPointerCapture?.(ev.pointerId);
      strip.toggleAttribute('data-held', true);
      setPaused(true);
      return;
    }
    drag.trail = [...drag.trail.filter((p) => ev.timeStamp - p.t < 90), { x: ev.clientX, t: ev.timeStamp }];
    pos = drag.from - dx;
    place();
  };
  const onUp = (ev: PointerEvent) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const { on, trail, x } = drag;
    drag = undefined;
    strip.removeAttribute('data-held');
    if (!on) {
      const hit = ev.type === 'pointerup' && Math.abs(ev.clientX - x) < SLIP ? photos.indexOf((ev.target as Element).closest<HTMLElement>('[data-photo]')!) : -1;
      if (hit >= 0 && hit !== lead) byHand(hit);
      return;
    }
    const first = trail[0]!;
    const last = trail[trail.length - 1]!;
    speed = last.t > first.t ? (-(last.x - first.x) / (last.t - first.t)) * 1000 : 0;
    // Where the throw would carry it, no further than the next photo over.
    const land = pos + speed * 0.25;
    const near = [lead - 1, lead, lead + 1].map((k) => (k + n) % n).reduce((a, b) => (Math.abs(way(centers[a]! - land)) <= Math.abs(way(centers[b]! - land)) ? a : b));
    byHand(near);
  };

  const onKey = (ev: KeyboardEvent) => {
    const step = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    ev.preventDefault();
    byHand(lead + step);
    if (dots.includes(doc.activeElement as HTMLButtonElement)) dots[lead]!.focus();
  };
  const onDot = dots.map((_, i) => () => byHand(i));
  const onPause = () => setPaused(!paused);

  strip.addEventListener('pointerdown', onDown);
  strip.addEventListener('pointermove', onMove);
  strip.addEventListener('pointerup', onUp);
  strip.addEventListener('pointercancel', onUp);
  pause.addEventListener('click', onPause);
  dots.forEach((d, i) => { d.addEventListener('click', onDot[i]!); d.addEventListener('keydown', onKey); });
  doc.addEventListener('visibilitychange', schedule);

  measure();
  const sized = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(() => measure()) : undefined;
  sized?.observe(strip);
  el.setAttribute('data-ready', '');
  mark();
  setPaused(paused);
  const seen = new IntersectionObserver((entries) => {
    const now = entries[entries.length - 1]!.isIntersecting;
    if (now === onScreen) return;
    onScreen = now;
    schedule();
  }, { threshold: 0.3 });
  seen.observe(strip);

  return () => {
    win.clearTimeout(timer);
    win.cancelAnimationFrame(frame);
    bar?.cancel();
    seen.disconnect();
    sized?.disconnect();
    strip.removeEventListener('pointerdown', onDown);
    strip.removeEventListener('pointermove', onMove);
    strip.removeEventListener('pointerup', onUp);
    strip.removeEventListener('pointercancel', onUp);
    pause.removeEventListener('click', onPause);
    dots.forEach((d, i) => { d.removeEventListener('click', onDot[i]!); d.removeEventListener('keydown', onKey); });
    doc.removeEventListener('visibilitychange', schedule);
    photos.forEach((p) => { p.style.transform = ''; p.removeAttribute('aria-hidden'); p.classList.remove('is-lead'); });
    el.removeAttribute('data-ready');
  };
}

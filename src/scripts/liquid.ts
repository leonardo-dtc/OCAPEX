import { shouldAnimate } from './motion';

/** The drawing's own units: a thousandth of an em. */
const WIDTH = 4199;
const EMPTY = 60; // just under the letters
const FULL = -830; // just over them
/** Where the front layer's surface rests once the name is full: across the middle, so it stays alive. */
const REST = -330;

const COLUMNS = 36;
const STEP = 1 / 120;
const SPRING = 70; // each column back to level
const SPREAD = 2_400; // each column pulled along by its neighbors: how fast a wave runs
const DRAG = 2.4;

/**
 * Liquid in the header's name: on hover (or keyboard focus) it pours in from the note's side, sloshes
 * level and keeps moving; the pointer stirs it, and it drains when the pointer leaves. The surface is
 * a row of columns on springs, so it answers to how the pointer moves and can turn round at any time.
 *
 * It runs only while there is liquid to show, and never with reduced motion or Save-Data (there the
 * letters only change color, in CSS). Returns a cleanup function.
 */
export function initLiquid(brand: HTMLElement): () => void {
  const win = brand.ownerDocument.defaultView ?? window;
  const back = brand.querySelector<SVGPathElement>('[data-liquid-back]');
  const front = brand.querySelector<SVGPathElement>('[data-liquid-front]');
  const svg = front?.ownerSVGElement;
  if (!back || !front || !svg || !shouldAnimate(win)) return () => {};

  const gap = (WIDTH + 200) / (COLUMNS - 1);
  const xs = Array.from({ length: COLUMNS }, (_, i) => i * gap - 100);
  const high = new Float64Array(COLUMNS); // how far each column stands over the level
  const speed = new Float64Array(COLUMNS);
  let level = 0; // 0 empty, 1 full
  let rate = 0;
  let want = 0;
  let clock = 0;
  let frame = 0;
  let then = 0;
  let at: number | undefined;

  const push = (force: (x: number, i: number) => number) => xs.forEach((x, i) => { speed[i]! += force(x, i); });

  const step = () => {
    clock += STEP;
    // The level: a critically damped spring, slower to fill than to drain.
    const w = want ? 4.6 : 7;
    rate += (w * w * (want - level) - 2 * w * rate) * STEP;
    level += rate * STEP;
    for (let i = 0; i < COLUMNS; i++) {
      const left = high[Math.max(0, i - 1)]!;
      const right = high[Math.min(COLUMNS - 1, i + 1)]!;
      speed[i]! += (-SPRING * high[i]! + SPREAD * (left + right - 2 * high[i]!)) * STEP;
      speed[i]! *= 1 - DRAG * STEP;
    }
    for (let i = 0; i < COLUMNS; i++) high[i]! += speed[i]! * STEP;
  };

  /** One layer: its surface through every column, closed under the letters. */
  const shape = (rest: number, way: 1 | -1, tall: number, pace: number) => {
    const y = (i: number) => {
      const swell = Math.sin(xs[i]! / 330 - way * clock * pace) * tall + Math.sin(xs[i]! / 170 + clock * pace * 0.7) * tall * 0.35;
      return EMPTY + (rest - EMPTY) * level - (high[way === 1 ? i : COLUMNS - 1 - i]! * (way === 1 ? 1 : 0.6)) - swell * Math.min(1, level * 2);
    };
    let d = `M${xs[0]} 100L${xs[0]} ${y(0).toFixed(1)}`;
    for (let i = 0; i < COLUMNS - 1; i++) d += `Q${xs[i]!.toFixed(1)} ${y(i).toFixed(1)} ${((xs[i]! + xs[i + 1]!) / 2).toFixed(1)} ${((y(i) + y(i + 1)) / 2).toFixed(1)}`;
    return `${d}L${xs[COLUMNS - 1]} ${y(COLUMNS - 1).toFixed(1)}V100Z`;
  };

  const tick = (now: number) => {
    let t = Math.min((now - then) / 1000, 0.05);
    then = now;
    for (; t > 0; t -= STEP) step();
    if (!want && level < 0.004) {
      frame = 0;
      level = rate = 0;
      high.fill(0);
      speed.fill(0);
      back.removeAttribute('d');
      front.removeAttribute('d');
      return;
    }
    back.setAttribute('d', shape(FULL, -1, 34, 2.6));
    front.setAttribute('d', shape(REST, 1, 62, 3.4));
    frame = win.requestAnimationFrame(tick);
  };
  const run = () => {
    if (frame) return;
    then = win.performance.now();
    frame = win.requestAnimationFrame(tick);
  };

  const fill = () => {
    if (want) return;
    want = 1;
    // Poured in at the note's end: it stands high there first, and the wave runs along the name.
    push((x) => 3_600 * Math.exp(-(((x - 150) / 700) ** 2)) - 700);
    run();
  };
  const drain = () => {
    if (!want || brand.matches(':focus-visible')) return;
    want = 0;
    at = undefined;
    push((x) => (x / WIDTH - 0.5) * 1_100);
  };

  const place = (ev: PointerEvent) => {
    const box = svg.getBoundingClientRect();
    return box.width ? ((ev.clientX - box.left) / box.width) * WIDTH : 0;
  };
  const onEnter = (ev: PointerEvent) => { if (ev.pointerType !== 'touch') fill(); };
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerType === 'touch') return;
    const x = place(ev);
    const moved = at === undefined ? 0 : Math.max(-500, Math.min(500, x - at));
    at = x;
    // It piles up ahead of the pointer and dips behind it.
    if (moved) push((c) => { const u = (c - x) / 320; return moved * 5 * u * Math.exp(-u * u); });
  };
  const onDown = (ev: PointerEvent) => { const x = place(ev); push((c) => -2_600 * Math.exp(-(((c - x) / 260) ** 2))); };
  const onLeave = () => drain();
  const onFocus = () => { if (brand.matches(':focus-visible')) fill(); };
  const onBlur = () => { if (!brand.matches(':hover')) drain(); };

  brand.addEventListener('pointerenter', onEnter);
  brand.addEventListener('pointermove', onMove);
  brand.addEventListener('pointerdown', onDown);
  brand.addEventListener('pointerleave', onLeave);
  brand.addEventListener('focus', onFocus);
  brand.addEventListener('blur', onBlur);
  return () => {
    win.cancelAnimationFrame(frame);
    brand.removeEventListener('pointerenter', onEnter);
    brand.removeEventListener('pointermove', onMove);
    brand.removeEventListener('pointerdown', onDown);
    brand.removeEventListener('pointerleave', onLeave);
    brand.removeEventListener('focus', onFocus);
    brand.removeEventListener('blur', onBlur);
  };
}

/**
 * The site's sliding highlight. It stretches as it goes: the edge in front runs ahead and the one
 * behind catches up (the two speeds are in controls.css; this only says where the edges go and which
 * way it is heading). Two uses:
 *
 * - initGlide: a picker's ink pill over the chosen button (the chart, every set of tabs, the amounts
 *   on the donation box).
 * - initGlow: a soft pill under whatever the pointer or the keyboard is on (the header, the lists,
 *   the dropdowns).
 *
 * Both return a cleanup function.
 */

const EDGES = ['--gt', '--gr', '--gb', '--gl'] as const;

/** Where el sits inside box, from layout alone: a pressed (scaled) button still measures whole. */
function offsetIn(el: HTMLElement, box: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (let n: HTMLElement | null = el; n && n !== box; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
}

/** Uncovers the part of `mark` (which fills `box`) that lies over `el`. `still`: jump, don't slide. */
export function slideTo(mark: HTMLElement, box: HTMLElement, el: HTMLElement, still = false): void {
  const { x, y } = offsetIn(el, box);
  const to = [y, box.offsetWidth - x - el.offsetWidth, box.offsetHeight - y - el.offsetHeight, x];
  // The mark fills the padding box, which starts inside the border.
  const { clientLeft: bl = 0, clientTop: bt = 0 } = box;
  to[1] -= 2 * bl;
  to[2] -= 2 * bt;
  const was = [parseFloat(mark.style.getPropertyValue('--gl')) || 0, parseFloat(mark.style.getPropertyValue('--gt')) || 0];
  const moved = Math.abs(to[3] - was[0]) >= Math.abs(to[0] - was[1]) ? to[3] - was[0] : to[0] - was[1];
  mark.dataset.dir = moved < 0 ? 'back' : 'on';
  mark.toggleAttribute('data-still', still);
  EDGES.forEach((name, i) => mark.style.setProperty(name, `${to[i]}px`));
  if (still) {
    void mark.offsetWidth; // the jump is drawn before sliding is allowed again
    mark.removeAttribute('data-still');
  }
}

const CHOSEN = '[aria-pressed="true"], [aria-selected="true"], :checked + *';

/**
 * A picker holds a second, inked copy of its labels ([data-glide]) laid exactly over the buttons;
 * only the part over the chosen one is uncovered, so each letter changes color as the edge passes
 * it. It follows aria-pressed, aria-selected or the checked radio, whoever sets it. Without the
 * script the chosen button is simply inked.
 */
export function initGlide(picker: HTMLElement): () => void {
  const glide = picker.querySelector<HTMLElement>('[data-glide]');
  if (!glide || typeof ResizeObserver === 'undefined') return () => {};
  let last: HTMLElement | null = null;

  const place = (still = false): void => {
    const on = picker.querySelector<HTMLElement>(CHOSEN);
    if (!on) { // a typed amount: no button is chosen
      glide.hidden = true;
      last = null;
      delete picker.dataset.gliding;
      return;
    }
    if (!on.offsetWidth) return;
    slideTo(glide, picker, on, still || !last);
    last = on;
    glide.hidden = false;
    picker.dataset.gliding = '';
  };

  const chosen = new MutationObserver(() => place());
  chosen.observe(picker, { subtree: true, attributeFilter: ['aria-pressed', 'aria-selected'] });
  const onChange = () => place();
  picker.addEventListener('change', onChange);
  picker.addEventListener('glide:sync', onChange);
  // Also runs once at the start, and when the fonts arrive or the picker is first shown.
  const sized = new ResizeObserver(() => place(true));
  sized.observe(picker);

  return () => {
    chosen.disconnect();
    sized.disconnect();
    picker.removeEventListener('change', onChange);
    picker.removeEventListener('glide:sync', onChange);
  };
}

/**
 * `<div data-glow="a">`: a soft pill behind the matching items inside, which slides to the one under
 * the pointer or with keyboard focus. When nothing is pointed at it rests on the current page's
 * item (aria-current), or fades out.
 */
export function initGlow(box: HTMLElement): () => void {
  const selector = box.dataset.glow || 'a';
  const glow = box.ownerDocument.createElement('span');
  glow.className = 'glow';
  glow.setAttribute('aria-hidden', 'true');
  box.prepend(glow);
  let shown = false;
  let at: HTMLElement | null = null; // what it is under now

  const itemOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>(selector) : null);
  const inside = (el: HTMLElement | null) => (el && box.contains(el) && el.offsetWidth ? el : null);
  const rest = () => inside([...box.querySelectorAll<HTMLElement>(selector)].find((el) => el.getAttribute('aria-current') === 'page') ?? null);

  const show = (el: HTMLElement | null, still = false): void => {
    at = el;
    if (!el) {
      shown = false;
      delete glow.dataset.on;
      return;
    }
    slideTo(glow, box, el, still || !shown);
    glow.dataset.on = '';
    shown = true;
  };

  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const el = inside(itemOf(e.target));
    if (el) show(el);
  };
  const onLeave = () => show(rest());
  const onFocus = (e: FocusEvent) => {
    const el = inside(itemOf(e.target));
    if (el && (e.target as Element).matches(':focus-visible')) show(el);
  };
  const onBlur = (e: FocusEvent) => {
    if (!box.contains(e.relatedTarget as Node | null)) show(rest());
  };
  box.addEventListener('pointerover', onOver);
  box.addEventListener('pointerleave', onLeave);
  box.addEventListener('focusin', onFocus);
  box.addEventListener('focusout', onBlur);
  const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => show(inside(at) ?? rest(), true)); // a row opening under it, say
  sized?.observe(box);

  return () => {
    sized?.disconnect();
    box.removeEventListener('pointerover', onOver);
    box.removeEventListener('pointerleave', onLeave);
    box.removeEventListener('focusin', onFocus);
    box.removeEventListener('focusout', onBlur);
    glow.remove();
  };
}

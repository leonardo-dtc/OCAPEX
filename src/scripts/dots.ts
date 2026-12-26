/**
 * What every interactive dot shares (the essay chart, the partner rows, the places map's pins on
 * Impact and Host a Visit): a tooltip on hover and focus, and, where a group calls rove(), one tab
 * stop for the group with the arrow keys to move inside it. A dot is a .dot-btn (a button or a
 * link) or an SVG a.pin, whose data-when, data-title, data-place and data-note say what it is; its
 * aria-label says the same for screen readers, so the tooltip is aria-hidden.
 */

const DOT = '.dot-btn, .pin';
type Dot = HTMLElement | SVGElement;

const asDot = (t: EventTarget | null): Dot | null =>
  t instanceof Element ? t.closest<HTMLElement | SVGElement>(DOT) : null;

/**
 * One tab stop per group: arrows, Home and End move between the group's dots. The box is an HTML
 * element even when the dots are SVG: Chrome makes an SVG element with focus listeners focusable.
 */
export function rove(box: HTMLElement, opts: { still?: boolean } = {}): void {
  // A dot merged into another (the chart's map view) is not there to move to.
  const list = () => Array.from(box.querySelectorAll<HTMLElement | SVGElement>(DOT)).filter((d) => !d.hasAttribute('data-merged'));
  const all = list();
  // Links are each a tab stop on their own: keep one (the first marked, else the first).
  const first = all.find((d) => d.tabIndex === 0) ?? all[0];
  all.forEach((d) => (d.tabIndex = d === first ? 0 : -1));
  box.addEventListener('keydown', (ev) => {
    const ds = list();
    const i = ds.indexOf(document.activeElement as Dot);
    if (i < 0) return;
    let j: number;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') j = i + 1;
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') j = i - 1;
    else if (ev.key === 'Home') j = 0;
    else if (ev.key === 'End') j = ds.length - 1;
    else return;
    ev.preventDefault();
    j = Math.min(ds.length - 1, Math.max(0, j));
    ds[i].tabIndex = -1;
    ds[j].tabIndex = 0;
    // A dot in a sticky chart is already on screen: scrolling to it would move the essay on.
    ds[j].focus({ preventScroll: !!opts.still });
  });
  box.addEventListener('focusin', (ev) => {
    const d = asDot(ev.target);
    if (!d) return;
    list().forEach((x) => (x.tabIndex = -1));
    d.tabIndex = 0;
  });
}

export interface DotTips {
  /** Keep the tooltip on its dot while the dot moves. */
  follow: () => void;
  /** The dot the tooltip is showing, if any. */
  current: () => Dot | null;
  hide: () => void;
}

let tips: DotTips | null = null;

/** The one tooltip for every dot on the page. Safe to call more than once. */
export function initDotTips(doc: Document): DotTips {
  if (tips) return tips;
  const tip = doc.createElement('div');
  tip.className = 'dot-tip';
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  doc.body.appendChild(tip);
  let on: Dot | null = null;

  const place = () => {
    if (!on) return;
    const win = doc.defaultView!;
    const r = (on.firstElementChild ?? on).getBoundingClientRect();
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    const x = Math.min(win.innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2));
    let y = r.top - th - 10;
    if (y < 8) y = r.bottom + 10;
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  const show = (dot: Dot) => {
    on = dot;
    const parts: Array<[string, string]> = [
      ['b', dot.dataset.when ?? ''],
      ['span', dot.dataset.title ?? ''],
      ['span', dot.dataset.place ?? ''],
      ['span', dot.dataset.note ?? ''],
    ];
    tip.replaceChildren(
      ...parts.map(([tag, text], k) => {
        const el = doc.createElement(tag);
        el.textContent = text;
        if (k === 1) el.className = 'dot-tip__title';
        if (k === 3) el.className = 'dot-tip__note';
        return el;
      }),
    );
    tip.hidden = false;
    place();
  };
  const hide = (dot?: Dot | null) => {
    if (dot && dot !== on) return;
    on = null;
    tip.hidden = true;
  };

  doc.addEventListener('pointerover', (ev) => { const d = asDot(ev.target); if (d) show(d); });
  doc.addEventListener('pointerout', (ev) => { const d = asDot(ev.target); if (d && (ev as PointerEvent).pointerType !== 'touch') hide(d); });
  doc.addEventListener('pointerdown', (ev) => { if (on && !asDot(ev.target)) hide(); });
  doc.addEventListener('focusin', (ev) => { const d = asDot(ev.target); if (d) show(d); });
  doc.addEventListener('focusout', (ev) => { const d = asDot(ev.target); if (d) hide(d); });
  doc.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') hide(); });
  let raf = 0;
  doc.defaultView?.addEventListener('scroll', () => {
    if (on && !raf) raf = requestAnimationFrame(() => { raf = 0; place(); });
  }, { passive: true });

  tips = { follow: place, current: () => on, hide: () => hide() };
  return tips;
}

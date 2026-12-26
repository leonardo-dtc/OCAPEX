/**
 * Tabs (components/Tabs.astro). In the HTML every panel is there, one after another, so without the
 * script the page simply reads on. With it, one panel shows at a time and the next one comes in from
 * the side its tab is on. Arrow keys, Home and End move between tabs. A link to anything inside a
 * panel (#imagina) opens that panel. Returns a cleanup function.
 */

/** How far a panel travels, and for how long. */
const SHIFT = 22;
const DURATION = 380;
const STAGGER = 45;
const EASE = 'cubic-bezier(.16, 1, .3, 1)';

export function initTabs(root: HTMLElement): () => void {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const list = root.querySelector<HTMLElement>('[role="tablist"]');
  if (!list) return () => {};
  const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]')];
  const panels = tabs.map((t) => doc.getElementById(t.getAttribute('aria-controls') ?? ''));
  if (!tabs.length || panels.some((p) => !p)) return () => {};
  let on = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));

  const arrive = (panel: HTMLElement, dir: number): void => {
    if (typeof panel.animate !== 'function') return;
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parts = [...panel.querySelectorAll<HTMLElement>('[data-stagger] > *')];
    (parts.length && !still ? parts : [panel]).forEach((el, i) => {
      el.animate(
        still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: `${dir * SHIFT}px 0` }, { opacity: 1, translate: '0 0' }],
        { duration: still ? 160 : DURATION, delay: i * STAGGER, easing: EASE, fill: 'backwards' },
      );
    });
  };

  const set = (i: number, animate = true): void => {
    const was = on;
    on = i;
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    panels.forEach((p, k) => (p!.hidden = k !== i));
    // Only for a visitor's own choice: at the start it would open the page partway down, at the tabs.
    if (animate) tabs[i].scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (animate && was !== i) arrive(panels[i]!, i > was ? 1 : -1);
    root.dispatchEvent(new CustomEvent('tabs:change', { detail: { id: panels[i]!.id } }));
  };

  const onClick = (e: MouseEvent) => {
    const i = tabs.findIndex((t) => t.contains(e.target as Node));
    if (i >= 0 && i !== on) set(i);
  };
  const onKey = (e: KeyboardEvent) => {
    const to: Record<string, number> = {
      ArrowRight: (on + 1) % tabs.length, ArrowLeft: (on - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1,
    };
    if (!(e.key in to)) return;
    e.preventDefault();
    set(to[e.key]);
    tabs[on].focus({ preventScroll: true });
  };
  const onHash = () => {
    let id = '';
    try {
      id = decodeURIComponent(win.location.hash.slice(1));
    } catch {
      return; // a malformed hash names nothing
    }
    const target = id ? doc.getElementById(id) : null;
    const i = target ? panels.findIndex((p) => p!.contains(target)) : -1;
    if (i < 0) return;
    if (i !== on) set(i, false);
    panels[i]!.scrollIntoView?.({ block: 'start' }); // its scroll-margin leaves room for the tabs
  };

  list.addEventListener('click', onClick);
  list.addEventListener('keydown', onKey);
  win.addEventListener('hashchange', onHash);
  set(on, false);
  root.dataset.ready = '';
  onHash();

  return () => {
    list.removeEventListener('click', onClick);
    list.removeEventListener('keydown', onKey);
    win.removeEventListener('hashchange', onHash);
    panels.forEach((p) => (p!.hidden = false));
    delete root.dataset.ready;
  };
}

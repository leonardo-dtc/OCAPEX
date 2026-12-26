import { slideTo } from './glide';

/**
 * The site's own dropdown over a native <select>, which stays in the page (hidden) as the value, so
 * forms, filters and links that set it work as before. Without the script the native one is used.
 *
 * A button (role="combobox") keeps the focus; the list under it is a listbox. Arrows, Home, End,
 * Page Up and Down and typing the first letters move; Enter, Space or Tab choose; Escape or a click
 * elsewhere closes it unchanged. With a mouse it opens on the press, and pressing, dragging to an
 * option and letting go chooses it. An option's data-note (a count) is written at its right.
 */

const refreshers = new WeakMap<HTMLSelectElement, () => void>();
/** Call after setting select.value from code: no event says so. */
export const syncSelect = (select: HTMLSelectElement): void => refreshers.get(select)?.();

const CHEVRON = 'M1 1.5 6 6.5 11 1.5';
const TICK = 'M1.5 5.5 5 9 12.5 1.5';
/** The tallest a list gets before it scrolls, and the room it wants before it opens upward. */
const TALLEST = 336;
const ROOM = 200;
const PAGE = 8;
let count = 0;

export function initSelect(select: HTMLSelectElement): () => void {
  if (refreshers.has(select)) return () => {};
  const doc = select.ownerDocument;
  const win = doc.defaultView!;
  const uid = `pick-${++count}`;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, attrs: Record<string, string> = {}) => {
    const el = doc.createElement(tag);
    el.className = cls;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const icon = (cls: string, box: string, d: string) => {
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('viewBox', box);
    svg.setAttribute('aria-hidden', 'true');
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  };

  const label = select.closest('label')?.querySelector<HTMLElement>('span');
  if (label && !label.id) label.id = `${uid}-label`;

  const pick = make('span', 'pick');
  const value = make('span', 'pick__value', { id: `${uid}-value` });
  const btn = make('button', 'pick__btn', {
    type: 'button', role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': `${uid}-list`,
    'aria-labelledby': [label?.id, value.id].filter(Boolean).join(' '),
  });
  btn.append(value, icon('pick__chevron', '0 0 12 8', CHEVRON));
  const pop = make('span', 'pick__pop');
  const scroller = make('span', 'pick__scroll');
  const list = make('span', 'pick__list', { role: 'listbox', id: `${uid}-list`, ...(label && { 'aria-labelledby': label.id }) });
  const glow = make('span', 'glow', { 'aria-hidden': 'true' });
  const inner = make('span', 'pick__inner');
  const options = [...select.options].map((o, i) => {
    const el = make('span', 'pick__opt', { role: 'option', id: `${uid}-${i}`, 'aria-selected': 'false' });
    const text = make('span', 'pick__text');
    text.textContent = o.dataset.label ?? o.text;
    el.append(icon('pick__tick', '0 0 14 11', TICK), text);
    if (o.dataset.note) {
      const note = make('span', 'pick__note');
      note.textContent = o.dataset.note;
      el.append(note);
    }
    list.append(el);
    return el;
  });
  inner.append(glow, list);
  scroller.append(inner);
  pop.append(scroller);
  pick.append(btn, pop);
  select.before(pick);
  select.hidden = true;

  let open = false;
  let active = -1;
  let dragging = false;
  let typed = '';
  let typing = 0;

  const refresh = (): void => {
    const i = Math.max(0, select.selectedIndex);
    value.textContent = select.options[i]?.dataset.label ?? select.options[i]?.text ?? '';
    pick.toggleAttribute('data-chosen', !!select.value);
    options.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
  };

  const activate = (i: number, still = false): void => {
    const to = Math.min(options.length - 1, Math.max(0, i));
    const first = active < 0;
    active = to;
    const el = options[to];
    btn.setAttribute('aria-activedescendant', el.id);
    options.forEach((o, k) => o.classList.toggle('is-active', k === to));
    slideTo(glow, inner, el, still || first);
    glow.dataset.on = '';
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight;
  };

  const show = (quick = false): void => {
    if (open) return;
    open = true;
    const r = btn.getBoundingClientRect();
    const below = win.innerHeight - r.bottom - 14;
    const above = r.top - 14;
    const up = below < ROOM && above > below;
    pick.dataset.side = up ? 'up' : 'down';
    pick.toggleAttribute('data-quick', quick);
    scroller.style.maxHeight = `${Math.min(TALLEST, Math.max(120, up ? above : below))}px`;
    pick.dataset.open = '';
    btn.setAttribute('aria-expanded', 'true');
    // Kept inside the window: it hangs from the button's right edge when its left one has no room.
    delete pick.dataset.align;
    if (r.left + pop.offsetWidth > doc.documentElement.clientWidth - 8) pick.dataset.align = 'end';
    active = -1;
    activate(select.selectedIndex, true);
  };

  const hide = (): void => {
    if (!open) return;
    open = false;
    dragging = false;
    delete pick.dataset.open;
    btn.setAttribute('aria-expanded', 'false');
    btn.removeAttribute('aria-activedescendant');
  };

  const choose = (i: number): void => {
    const changed = i !== select.selectedIndex;
    select.selectedIndex = i;
    refresh();
    hide();
    if (changed) select.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /** The next option that starts with what was typed; repeating one letter walks through its options. */
  const find = (key: string): void => {
    win.clearTimeout(typing);
    typing = win.setTimeout(() => (typed = ''), 600);
    typed += key.toLowerCase();
    const same = [...typed].every((c) => c === typed[0]);
    const want = same ? typed[0] : typed;
    const from = active < 0 ? select.selectedIndex : active;
    for (let k = same ? 1 : 0; k <= options.length; k++) {
      const i = (from + k) % options.length;
      const text = (select.options[i].dataset.label ?? select.options[i].text).toLowerCase();
      if (text.startsWith(want)) return activate(i);
    }
  };

  const optionAt = (t: EventTarget | null) => (t instanceof Element ? options.indexOf(t.closest<HTMLElement>('.pick__opt')!) : -1);

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (open) hide();
    else {
      show();
      dragging = true;
    }
    btn.dataset.pressed = ''; // the click that follows is this same press
  };
  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    if ('pressed' in btn.dataset) {
      delete btn.dataset.pressed;
      return;
    }
    if (open) hide();
    else show(e.detail === 0);
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    const i = optionAt(e.target);
    if (i >= 0) choose(i);
    if (!btn.contains(e.target as Node)) delete btn.dataset.pressed;
  };
  const onPopClick = (e: MouseEvent) => {
    e.preventDefault(); // inside a <label>, or the click would press the button again
    e.stopPropagation();
    const i = optionAt(e.target);
    if (open && i >= 0) choose(i);
  };
  const onMove = (e: PointerEvent) => {
    const i = optionAt(e.target);
    if (i >= 0 && i !== active) activate(i);
  };
  // Keeps the focus on the button while the list is used with a mouse.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const { key } = e;
    const printable = key.length === 1 && key !== ' ';
    if (!open) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End'].includes(key) && !printable) return;
      e.preventDefault();
      show(true);
      if (key === 'Home') activate(0, true);
      else if (key === 'End') activate(options.length - 1, true);
      else if (printable) find(key);
      return;
    }
    if (key === 'Tab') return choose(active);
    if (key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      return hide();
    }
    const to: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1, PageDown: active + PAGE, PageUp: active - PAGE };
    if (key in to) activate(to[key]);
    else if (key === 'Enter' || (key === ' ' && !typed)) choose(active);
    else if (printable || key === ' ') find(key);
    else return;
    e.preventDefault();
  };
  const onOutside = (e: Event) => {
    if (open && !pick.contains(e.target as Node)) hide();
  };
  const onBlur = (e: FocusEvent) => {
    if (!pick.contains(e.relatedTarget as Node | null)) hide();
  };
  const onReset = () => win.setTimeout(refresh, 0);

  btn.addEventListener('pointerdown', onDown);
  btn.addEventListener('click', onClick);
  btn.addEventListener('keydown', onKey);
  btn.addEventListener('blur', onBlur);
  pop.addEventListener('click', onPopClick);
  pop.addEventListener('pointermove', onMove);
  pop.addEventListener('mousedown', keepFocus);
  select.addEventListener('change', refresh);
  select.form?.addEventListener('reset', onReset);
  doc.addEventListener('pointerup', onUp);
  doc.addEventListener('pointerdown', onOutside);
  refreshers.set(select, refresh);
  refresh();

  return () => {
    win.clearTimeout(typing);
    select.removeEventListener('change', refresh);
    select.form?.removeEventListener('reset', onReset);
    doc.removeEventListener('pointerup', onUp);
    doc.removeEventListener('pointerdown', onOutside);
    refreshers.delete(select);
    pick.remove();
    select.hidden = false;
  };
}

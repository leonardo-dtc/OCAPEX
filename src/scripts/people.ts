/**
 * The Team page's cards. In the HTML each card holds everything about its person. With the script
 * the card is a button: it opens a sheet with their print and words, and the arrows (or the arrow
 * keys) go on to the next person in the same group, coming in from that side. Closing returns the
 * focus to the card of whoever was last on show. Returns a cleanup function.
 */
const SHIFT = 26;
const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const ARROW = { prev: 'M15 5.5 8.5 12 15 18.5', next: 'M9 5.5 15.5 12 9 18.5' };

export function initPeople(root: HTMLElement): () => void {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const cards = [...root.querySelectorAll<HTMLElement>('.person-card')];
  if (!cards.length) return () => {};

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: Element): HTMLElementTagNameMap[K] => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    parent?.append(node);
    return node;
  };
  const round = (parent: Element, label: string, path: string, cls = ''): HTMLButtonElement => {
    const b = el('button', `round-btn ${cls}`.trim(), parent);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="line" d="${path}"/></svg>`;
    return b;
  };

  const sheet = el('dialog', 'sheet person-sheet');
  // The page has a sheet for each part of the team, so each names its own heading.
  const nameId = `person-sheet-name-${doc.querySelectorAll('.person-sheet').length + 1}`;
  sheet.setAttribute('aria-labelledby', nameId);
  const view = el('div', 'person-sheet__view', sheet);
  const photo = el('div', 'person-sheet__photo', view);
  const words = el('div', 'person-sheet__words', view);
  words.tabIndex = -1;
  const name = el('h2', '', words);
  name.id = nameId;
  const role = el('p', 'person-sheet__role', words);
  const detail = el('div', 'person-sheet__detail', words);
  const foot = el('div', 'person-sheet__foot', sheet);
  const count = el('p', 'person-sheet__count', foot);
  const btns = el('div', 'person-sheet__btns', foot);
  const prev = round(btns, 'Previous person', ARROW.prev);
  const next = round(btns, 'Next person', ARROW.next);
  const close = round(sheet, 'Close', 'M6.5 6.5 17.5 17.5 M17.5 6.5 6.5 17.5', 'person-sheet__close');
  (root.closest('main') ?? doc.body).append(sheet); // in main, its links look like the page's

  let group: HTMLElement[] = [];
  let at = 0;

  const show = (i: number, dir = 0): void => {
    at = (i + group.length) % group.length;
    const card = group[at];
    const img = card.querySelector('img')!.cloneNode() as HTMLImageElement;
    img.loading = 'eager';
    img.sizes = '(min-width: 46rem) 24rem, 13rem';
    photo.replaceChildren(img);
    name.textContent = card.querySelector('.person-card__name')!.textContent;
    role.textContent = card.querySelector('.person-card__role')!.textContent;
    detail.replaceChildren(...[...card.querySelector('[data-detail]')!.childNodes].map((n) => n.cloneNode(true)));
    count.textContent = `${at + 1} of ${group.length}`;
    words.scrollTop = 0;
    view.scrollTop = 0;
    if (!dir || typeof photo.animate !== 'function') return;
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    [photo, words].forEach((part, k) => part.animate(
      still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: `${dir * SHIFT}px 0` }, { opacity: 1, translate: '0 0' }],
      { duration: still ? 160 : 360, delay: k * 40, easing: EASE, fill: 'backwards' },
    ));
  };

  const open = (card: HTMLElement): void => {
    group = [...card.parentElement!.querySelectorAll<HTMLElement>(':scope > .person-card')];
    const alone = group.length < 2;
    foot.hidden = alone;
    show(group.indexOf(card));
    sheet.showModal();
    words.focus({ preventScroll: true });
    doc.documentElement.style.overflow = 'hidden';
  };
  const onClose = () => {
    doc.documentElement.style.overflow = '';
    group[at]?.querySelector<HTMLElement>('.person-card__open')?.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent) => {
    if (foot.hidden || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    show(at + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1);
  };
  // A press that starts and ends on the dimmed page closes; selecting text out of the sheet does not.
  let downOutside = false;
  const outside = (e: MouseEvent) => {
    const r = sheet.getBoundingClientRect();
    return e.target === sheet && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  };
  sheet.addEventListener('pointerdown', (e) => (downOutside = outside(e)));
  sheet.addEventListener('click', (e) => {
    if (downOutside && outside(e)) sheet.close();
  });
  sheet.addEventListener('close', onClose);
  sheet.addEventListener('keydown', onKey);
  prev.addEventListener('click', () => show(at - 1, -1));
  next.addEventListener('click', () => show(at + 1, 1));
  close.addEventListener('click', () => sheet.close());

  const undo = cards.map((card) => {
    const h = card.querySelector<HTMLElement>('.person-card__name')!;
    const text = h.textContent ?? '';
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'person-card__open';
    b.setAttribute('aria-haspopup', 'dialog');
    b.textContent = text;
    h.replaceChildren(b);
    b.addEventListener('click', () => open(card));
    const plus = el('span', 'person-card__plus', card.querySelector('.person-card__photo')!);
    plus.setAttribute('aria-hidden', 'true');
    return () => {
      h.textContent = text;
      plus.remove();
    };
  });

  return () => {
    undo.forEach((f) => f());
    if (sheet.open) sheet.close();
    doc.documentElement.style.overflow = '';
    sheet.remove();
  };
}

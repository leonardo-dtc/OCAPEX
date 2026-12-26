// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initPeople } from '../../src/scripts/people';
import { initSelect, syncSelect } from '../../src/scripts/select';
import { initShelf } from '../../src/scripts/shelf';
import { initTabs } from '../../src/scripts/tabs';
import { initTimeline } from '../../src/scripts/timeline';

const key = (el: Element, k: string) => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};
const size = (el: Element, box: Record<string, number>) => {
  for (const [k, v] of Object.entries(box)) Object.defineProperty(el, k, { configurable: true, value: v });
};
let stop: () => void = () => {};
beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q })) as unknown as typeof window.matchMedia;
  history.replaceState(null, '', '/');
});
afterEach(() => {
  stop();
  stop = () => {};
  document.body.innerHTML = '';
});

describe('the dropdown (scripts/select.ts)', () => {
  function mount() {
    document.body.innerHTML = `<form><label><span>Year</span><select name="year"><option value="">All</option><option value="2026" data-note="28 visits">2026</option><option value="2025">2025</option></select></label><button type="reset">Clear</button></form>`;
    const select = document.querySelector('select')!;
    stop = initSelect(select);
    const btn = document.querySelector<HTMLElement>('.pick__btn')!;
    return { select, btn, pick: document.querySelector<HTMLElement>('.pick')!, opts: [...document.querySelectorAll<HTMLElement>('.pick__opt')] };
  }

  it('takes the native select’s place, keeps it as the value, and is named by its label', () => {
    const { select, btn, opts } = mount();
    expect(select.hidden).toBe(true);
    expect(btn.getAttribute('role')).toBe('combobox');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    const names = btn.getAttribute('aria-labelledby')!.split(' ').map((id) => document.getElementById(id)?.textContent);
    expect(names).toEqual(['Year', 'All']);
    expect(opts.map((o) => o.querySelector('.pick__text')?.textContent)).toEqual(['All', '2026', '2025']);
    expect(opts[1].querySelector('.pick__note')?.textContent).toBe('28 visits');
  });

  it('works from the keyboard: down, down, Enter chooses and says so with a change event', () => {
    const { select, btn, pick } = mount();
    const changed = vi.fn();
    select.form!.addEventListener('change', changed);
    key(btn, 'ArrowDown');
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(pick.hasAttribute('data-quick')).toBe(true); // no animation for a key press
    key(btn, 'ArrowDown');
    key(btn, 'ArrowDown');
    expect(document.getElementById(btn.getAttribute('aria-activedescendant')!)?.textContent).toContain('2025');
    key(btn, 'Enter');
    expect(select.value).toBe('2025');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.pick__value')?.textContent).toBe('2025');
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('Escape closes it and changes nothing; typing finds an option', () => {
    const { select, btn } = mount();
    key(btn, 'ArrowDown');
    key(btn, 'ArrowDown');
    key(btn, 'Escape');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(select.value).toBe('');
    for (const c of '2025') key(btn, c);
    key(btn, 'Enter');
    expect(select.value).toBe('2025');
  });

  it('chooses with a click, and closes when the press is elsewhere', () => {
    const { select, btn, opts } = mount();
    btn.click();
    opts[1].click();
    expect(select.value).toBe('2026');
    btn.click();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('follows the select when code or a form reset sets it', async () => {
    const { select } = mount();
    const shown = () => document.querySelector('.pick__value')?.textContent;
    select.value = '2026';
    syncSelect(select);
    expect(shown()).toBe('2026');
    select.form!.reset();
    await new Promise((r) => setTimeout(r, 5));
    expect(shown()).toBe('All');
  });

  it('leaves the page as it was when taken away', () => {
    const { select } = mount();
    stop();
    stop = () => {};
    expect(select.hidden).toBe(false);
    expect(document.querySelector('.pick')).toBeNull();
  });
});

describe('tabs (scripts/tabs.ts)', () => {
  function mount() {
    document.body.innerHTML = `<div data-tabs><div role="tablist">
      <button role="tab" aria-controls="one" aria-selected="true">One</button><button role="tab" aria-controls="two" aria-selected="false" tabindex="-1">Two</button>
    </div><div id="one" role="tabpanel">1</div><div id="two" role="tabpanel"><p id="inside">2</p></div></div>`;
    const root = document.querySelector<HTMLElement>('[data-tabs]')!;
    stop = initTabs(root);
    return { tabs: [...root.querySelectorAll<HTMLElement>('[role="tab"]')], one: document.getElementById('one')!, two: document.getElementById('two')! };
  }

  it('shows one panel at a time; without the script both are there', () => {
    const { tabs, one, two } = mount();
    expect([one.hidden, two.hidden]).toEqual([false, true]);
    tabs[1].click();
    expect([one.hidden, two.hidden]).toEqual([true, false]);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    stop();
    expect([one.hidden, two.hidden]).toEqual([false, false]);
  });

  it('moves with the arrow keys, round the end, and takes the focus along', () => {
    const { tabs, two, one } = mount();
    tabs[0].focus();
    key(tabs[0], 'ArrowRight');
    expect(two.hidden).toBe(false);
    expect(document.activeElement).toBe(tabs[1]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([-1, 0]);
    key(tabs[1], 'ArrowRight');
    expect(one.hidden).toBe(false);
  });

  it('never scrolls the page as it starts, only for a tab someone picks', () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { tabs } = mount();
    expect(scroll).not.toHaveBeenCalled();
    tabs[1].click();
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it('opens the panel a link points into', () => {
    const { two } = mount();
    history.replaceState(null, '', '#inside');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(two.hidden).toBe(false);
  });
});

describe('shelves (scripts/shelf.ts)', () => {
  function mount(content: number) {
    document.body.innerHTML = '<div data-shelf><ul data-row></ul><span data-track></span><button data-prev></button><button data-next></button></div>';
    const root = document.querySelector<HTMLElement>('[data-shelf]')!;
    const row = root.querySelector<HTMLElement>('[data-row]')!;
    size(row, { clientWidth: 400, scrollWidth: content });
    row.scrollBy = vi.fn() as unknown as typeof row.scrollBy;
    stop = initShelf(root);
    return { root, row, prev: root.querySelector<HTMLButtonElement>('[data-prev]')!, next: root.querySelector<HTMLButtonElement>('[data-next]')! };
  }

  it('keeps its arrows away while everything fits', () => {
    expect(mount(400).root.hasAttribute('data-over')).toBe(false);
  });

  it('starts with only the way forward, and moves most of a screen at a time', () => {
    const { root, row, prev, next } = mount(1000);
    expect(root.hasAttribute('data-over')).toBe(true);
    expect([prev.disabled, next.disabled]).toEqual([true, false]);
    next.click();
    expect(row.scrollBy).toHaveBeenCalledWith({ left: 320, behavior: 'smooth' });
  });
});

describe('Our Story’s timeline (scripts/timeline.ts)', () => {
  function mount() {
    document.body.innerHTML = `<section><div data-timeline-years hidden><button data-year="2022" aria-pressed="true">2022</button><button data-year="2026" aria-pressed="false">2026</button></div>
      <ul data-row><li data-year="2022"></li><li data-year="2022"></li><li data-year="2026"></li><li data-year="2026"></li></ul></section>`;
    const root = document.querySelector<HTMLElement>('section')!;
    const row = root.querySelector<HTMLElement>('[data-row]')!;
    size(row, { clientWidth: 300, scrollWidth: 800 });
    [...row.children].forEach((li, i) => size(li, { offsetLeft: 20 + i * 200 }));
    row.scrollTo = vi.fn() as unknown as typeof row.scrollTo;
    stop = initTimeline(root);
    return { years: root.querySelector<HTMLElement>('[data-timeline-years]')!, row, buttons: [...root.querySelectorAll('button')] };
  }

  it('shows the years, and a year goes to where it starts on the line', () => {
    const { years, row, buttons } = mount();
    expect(years.hidden).toBe(false);
    buttons[1].click();
    expect(row.scrollTo).toHaveBeenCalledWith({ left: 400, behavior: 'smooth' });
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });

  it('keeps the highlight on the year in view as the line is scrolled', async () => {
    const { row, buttons } = mount();
    row.scrollLeft = 390;
    row.dispatchEvent(new Event('scroll'));
    await new Promise((r) => setTimeout(r, 40));
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
  });
});

describe('the Team page’s cards (scripts/people.ts)', () => {
  const card = (name: string) => `<article class="person-card"><div class="person-card__photo"><img src="/${name}.jpg" alt="${name}"></div><h3 class="person-card__name">${name}</h3><p class="person-card__role">Violin</p><div data-detail><p>About ${name}</p></div></article>`;
  function mount() {
    document.body.innerHTML = `<section><div>${card('Ana')}${card('Ben')}</div></section>`;
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
    stop = initPeople(document.querySelector('section')!);
    const sheet = document.querySelector('dialog')!;
    return { sheet, buttons: [...document.querySelectorAll<HTMLButtonElement>('.person-card__open')], says: () => sheet.querySelector('.person-sheet__words')!.textContent };
  }

  it('makes each name a button that opens that person’s sheet', () => {
    const { sheet, buttons, says } = mount();
    expect(buttons.map((b) => b.textContent)).toEqual(['Ana', 'Ben']);
    buttons[1].click();
    expect(sheet.hasAttribute('open')).toBe(true);
    expect(says()).toBe('BenViolinAbout Ben');
    expect(sheet.querySelector('.person-sheet__count')?.textContent).toBe('2 of 2');
  });

  it('names each sheet by its own heading when the page has several', () => {
    document.body.innerHTML = `<section id="a"><div>${card('Ana')}</div></section><section id="b"><div>${card('Ben')}</div></section>`;
    const stops = ['a', 'b'].map((id) => initPeople(document.getElementById(id)!));
    stop = () => stops.forEach((f) => f());
    document.querySelectorAll<HTMLButtonElement>('.person-card__open').forEach((b) => b.click());
    const labels = [...document.querySelectorAll('dialog')].map((d) => document.getElementById(d.getAttribute('aria-labelledby')!)?.textContent);
    expect(labels).toEqual(['Ana', 'Ben']);
  });

  it('goes on with the arrows, round the end, and gives the focus to the last one shown', () => {
    const { sheet, buttons, says } = mount();
    buttons[1].click();
    key(sheet, 'ArrowRight');
    expect(says()).toContain('About Ana');
    sheet.querySelector<HTMLButtonElement>('.person-sheet__close')!.click();
    expect(sheet.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(buttons[0]);
    expect(document.documentElement.style.overflow).toBe('');
  });
});

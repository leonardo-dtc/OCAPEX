// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initGlide, initGlow } from '../../src/scripts/glide';

let resize: () => void = () => {};
class FakeResize {
  constructor(cb: () => void) { resize = cb; }
  observe() { resize(); }
  disconnect() { resize = () => {}; }
}
const size = (el: Element, box: Record<string, number>) => {
  for (const [k, v] of Object.entries(box)) Object.defineProperty(el, k, { configurable: true, value: v });
};
const settle = () => new Promise((r) => setTimeout(r, 0));

/** The four edges of what is uncovered: top, right, bottom, left. */
const edges = (el: HTMLElement) => ['--gt', '--gr', '--gb', '--gl'].map((e) => el.style.getPropertyValue(e)).join(' ');

let stop: () => void = () => {};
function mount(shown = true) {
  document.body.innerHTML = `<div class="seg"><button aria-pressed="true">Year</button><button aria-pressed="false">Map</button><span data-glide hidden></span></div>`;
  const picker = document.querySelector<HTMLElement>('.seg')!;
  const [year, map] = [...picker.querySelectorAll('button')];
  const show = () => {
    size(picker, { offsetWidth: 204, offsetHeight: 44, clientLeft: 2, clientTop: 2 }); // a 2px border
    size(year, { offsetLeft: 4, offsetTop: 4, offsetWidth: 90, offsetHeight: 32 });
    size(map, { offsetLeft: 94, offsetTop: 4, offsetWidth: 102, offsetHeight: 32 });
  };
  if (shown) show();
  stop = initGlide(picker);
  return { picker, year, map, show, glide: picker.querySelector<HTMLElement>('[data-glide]')! };
}

beforeEach(() => { (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResize; });
afterEach(() => stop());

describe('initGlide', () => {
  it('uncovers the labels over the pressed button, and follows aria-pressed whoever sets it', async () => {
    const { year, map, glide } = mount();
    expect(glide.hidden).toBe(false);
    expect(edges(glide)).toBe('4px 106px 4px 4px');
    year.setAttribute('aria-pressed', 'false');
    map.setAttribute('aria-pressed', 'true');
    await settle();
    expect(edges(glide)).toBe('4px 4px 4px 94px');
    expect(glide.dataset.dir).toBe('on'); // heading right: that edge runs ahead
    map.setAttribute('aria-pressed', 'false');
    year.setAttribute('aria-pressed', 'true');
    await settle();
    expect(glide.dataset.dir).toBe('back');
  });
  it('waits while the picker is not shown, leaving the plain pressed style', () => {
    const { picker, glide, show } = mount(false);
    expect(glide.hidden).toBe(true);
    expect(picker.hasAttribute('data-gliding')).toBe(false);
    show();
    resize();
    expect(glide.hidden).toBe(false);
  });
  it('goes when nothing is chosen (an amount typed by hand) and comes back with the next choice', () => {
    document.body.innerHTML = '<div class="seg"><label><input type="radio" name="a" checked><span>$25</span></label><label><input type="radio" name="a"><span>$50</span></label><span data-glide hidden></span></div>';
    const picker = document.querySelector<HTMLElement>('.seg')!;
    const [first, second] = [...picker.querySelectorAll('input')];
    size(picker, { offsetWidth: 200, offsetHeight: 40 });
    picker.querySelectorAll('label span').forEach((s, i) => size(s, { offsetLeft: i * 100, offsetTop: 0, offsetWidth: 100, offsetHeight: 40 }));
    const glide = picker.querySelector<HTMLElement>('[data-glide]')!;
    stop = initGlide(picker);
    expect(glide.hidden).toBe(false);
    first.checked = false;
    picker.dispatchEvent(new Event('glide:sync'));
    expect(glide.hidden).toBe(true);
    expect(picker.hasAttribute('data-gliding')).toBe(false);
    second.checked = true;
    picker.dispatchEvent(new Event('change'));
    expect(glide.hidden).toBe(false);
    expect(edges(glide)).toBe('0px 0px 0px 100px');
  });
});

describe('initGlow', () => {
  const over = (el: Element) => {
    const e = new Event('pointerover', { bubbles: true });
    Object.defineProperty(e, 'pointerType', { value: 'mouse' });
    el.dispatchEvent(e);
  };
  function links(current = '') {
    document.body.innerHTML = `<nav data-glow="a">${['a', 'b'].map((n) => `<a href="/${n}"${n === current ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
    const box = document.querySelector<HTMLElement>('nav')!;
    size(box, { offsetWidth: 200, offsetHeight: 40 });
    box.querySelectorAll('a').forEach((a, i) => size(a, { offsetLeft: i * 100, offsetTop: 0, offsetWidth: 100, offsetHeight: 40 }));
    stop = initGlow(box);
    return { box, glow: box.querySelector<HTMLElement>('.glow')!, items: [...box.querySelectorAll('a')] };
  }

  it('rests on the current page, follows the pointer, and goes back when it leaves', () => {
    const { box, glow, items } = links('b');
    expect(glow.getAttribute('aria-hidden')).toBe('true');
    expect(edges(glow)).toBe('0px 0px 0px 100px');
    over(items[0]);
    expect(edges(glow)).toBe('0px 100px 0px 0px');
    box.dispatchEvent(new Event('pointerleave'));
    expect(edges(glow)).toBe('0px 0px 0px 100px');
  });

  it('shows nothing at rest where no item is the current page, and stays under the pointer when the box grows', () => {
    const { box, glow, items } = links();
    expect(glow.hasAttribute('data-on')).toBe(false);
    over(items[1]);
    resize(); // the row under the pointer opened
    expect(glow.hasAttribute('data-on')).toBe(true);
    box.dispatchEvent(new Event('pointerleave'));
    expect(glow.hasAttribute('data-on')).toBe(false);
  });
});

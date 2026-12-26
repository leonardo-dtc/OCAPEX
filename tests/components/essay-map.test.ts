import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { beforeAll, describe, expect, it } from 'vitest';
import EssayChart from '../../src/components/home/EssayChart.astro';
import { initEssay } from '../../src/scripts/essay';

// The chart's map view: a place is one dot (Leonardo, 2026-12-25). The dots of a place slide into
// its last concert's, which then speaks for the place; the other two views have every concert.

let doc: Document;
const dots = () => [...doc.querySelectorAll<HTMLElement>('.g-dots .dot-btn')];
const shown = () => dots().filter((d) => !d.hasAttribute('data-merged'));
const view = (v: string) => doc.querySelector<HTMLButtonElement>(`[data-view="${v}"]`)!.click();

beforeAll(async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(EssayChart, { props: { listed: 'archive' } });
  const { window } = new JSDOM(`<body>${html}</body>`);
  Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 860 });
  Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { get: () => 560 });
  // Reduced motion: each view is simply there.
  window.matchMedia = ((media: string) => ({ media, matches: media.includes('reduce'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  doc = window.document;
  initEssay(doc.querySelector<HTMLElement>('[data-essay]')!);
});

describe('the chart on the map', () => {
  it('starts with a dot for each concert', () => {
    expect(doc.querySelector('[data-essay]')?.hasAttribute('data-ready')).toBe(true);
    expect(shown().length).toBe(dots().length);
  });

  it('leaves one dot per place, saying its visits, and one tab stop among them', () => {
    const before = dots().map((d) => d.getAttribute('aria-label'));
    view('map');
    const places = doc.querySelectorAll('select[data-place] option[data-note]').length;
    expect(shown().length).toBe(places);
    const sunscape = shown().filter((d) => d.dataset.title === 'Sunscape Boca Raton');
    expect(sunscape.length).toBe(1);
    expect(sunscape[0].dataset.when).toMatch(/^\d+ visits$/);
    expect(sunscape[0].dataset.note).toBe('senior living and memory care');
    expect(sunscape[0].getAttribute('aria-label')).toMatch(/^Sunscape Boca Raton, Boca Raton, Florida\. Senior living and memory care\. \d+ visits\.$/);
    // A place with one concert keeps that concert's date and name.
    const river = shown().filter((d) => d.dataset.title === 'RiverCourt Residences Concert');
    expect(river.map((d) => d.dataset.when?.replace(/\u00a0/g, ' '))).toEqual(['November 1, 2026']);
    expect(dots().filter((d) => d.tabIndex === 0).length).toBe(1);
    expect(shown().filter((d) => d.tabIndex === 0).length).toBe(1);
    // Back to the years: every concert again, in its own words.
    view('year');
    expect(shown().length).toBe(dots().length);
    expect(dots().map((d) => d.getAttribute('aria-label'))).toEqual(before);
  });

  it('lists every visit when a place is chosen on the map', () => {
    view('map');
    const el = shown().find((d) => d.dataset.title === 'Sunscape Boca Raton')!;
    el.click();
    const read = doc.querySelector('.g-read')!;
    expect(read.querySelector('h4')?.textContent).toBe('Sunscape Boca Raton');
    expect(`${read.querySelectorAll('.rd-list li').length} visits`).toBe(el.dataset.when);
    expect(el.getAttribute('aria-pressed')).toBe('true');
  });

  it('lets a chosen place go: its dot again, another dot, the empty stage, or Clear (Leonardo, 2026-12-25)', () => {
    const read = doc.querySelector('.g-read')!;
    const chosen = () => read.querySelector('h4')?.textContent ?? null;
    const lit = () => dots().filter((d) => d.getAttribute('aria-pressed') === 'true').length;
    const idle = read.textContent;
    for (const v of ['map', 'year', 'kind']) {
      view(v);
      doc.querySelector<HTMLElement>('.g-stage')!.click();
      expect(chosen(), v).toBeNull();
      const [a, b] = ['Sunscape Boca Raton', 'Aston Gardens'].map((name) => shown().filter((d) => (d.dataset.place ?? '').startsWith(name) || (d.dataset.title ?? '').startsWith(name)));
      a[0].click();
      expect(chosen(), v).toBe('Sunscape Boca Raton');
      // Any lit dot of the place clears it, not only the one that was clicked.
      a.at(-1)!.click();
      expect(chosen(), v).toBeNull();
      expect(lit()).toBe(0);
      expect(doc.querySelector<HTMLSelectElement>('select[data-place]')!.value).toBe('');
      expect(doc.querySelector('.g-dots')!.classList.contains('has-sel')).toBe(false);
      a[0].click();
      b[0].click();
      expect(chosen(), v).toBe('Aston Gardens at Parkland Commons');
      const clear = read.querySelector<HTMLButtonElement>('.rd-clear')!;
      clear.focus();
      clear.click();
      expect(chosen(), v).toBeNull();
      expect((doc.activeElement as HTMLElement).classList.contains('dot-btn'), v).toBe(true);
    }
    expect(idle).not.toBe(read.textContent);
  });
});

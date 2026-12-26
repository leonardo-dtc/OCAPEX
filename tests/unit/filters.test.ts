// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { countText, matches, parseFilters, toSearch } from '../../src/lib/filters';
import { initArchiveFilters } from '../../src/scripts/archive-filters';

// jsdom has no matchMedia; the filters ask it whether to fade the list.
window.matchMedia ??= vi.fn().mockReturnValue({ matches: true });

const known = {
  chapters: ['south-florida', 'groton'], years: ['2025', '2026'], types: ['memory-care', 'hospital'], partners: ['imagina'], venues: ['sunscape-boca-raton'],
};

describe('parseFilters', () => {
  it('drops unknown values (Review Focus 3)', () => {
    expect(parseFilters('?venue=nope&year=1999&type=memory-care&chapter=boston', known)).toEqual({ type: 'memory-care' });
  });
  it('drops unknown keys and accepts all known ones', () => {
    expect(parseFilters('?x=1&chapter=groton&year=2025&partner=imagina&venue=sunscape-boca-raton', known)).toEqual({
      chapter: 'groton', year: '2025', partner: 'imagina', venue: 'sunscape-boca-raton',
    });
  });
  it('handles empty input', () => {
    expect(parseFilters('', known)).toEqual({});
  });
});

describe('matches / toSearch', () => {
  const entry = { chapter: 'south-florida', year: '2025', type: 'hospital', partner: '', venue: 'v' };
  it('empty filter matches', () => expect(matches(entry, {})).toBe(true));
  it('mismatch fails', () => expect(matches(entry, { year: '2026' })).toBe(false));
  it('all fields must match', () => expect(matches(entry, { year: '2025', type: 'hospital' })).toBe(true));
  it('filters by chapter', () => {
    expect(matches(entry, { chapter: 'south-florida' })).toBe(true);
    expect(matches(entry, { chapter: 'groton' })).toBe(false);
    expect(matches({ ...entry, chapter: 'groton' }, { chapter: 'groton', year: '2025' })).toBe(true);
  });
  it('toSearch', () => {
    expect(toSearch({ year: '2025' })).toBe('?year=2025');
    expect(toSearch({ chapter: 'groton', year: '2026' })).toBe('?chapter=groton&year=2026');
    expect(toSearch({})).toBe('');
  });
});

const HTML = `
<form id="archive-filters" data-archive-filters hidden>
  <button type="reset">Clear filters</button>
  <select id="filter-chapter"><option value="">All</option><option value="south-florida">South Florida</option><option value="groton">Groton, Massachusetts</option></select>
  <select id="filter-year"><option value="">All</option><option value="2025">2025</option><option value="2026">2026</option></select>
  <select id="filter-type"><option value="">All</option><option value="hospital">Hospitals</option></select>
  <select id="filter-partner"><option value="">All</option><option value="imagina">Imagina</option></select>
  <select id="filter-venue"><option value="">All</option><option value="v">V</option></select>
</form>
<p id="archive-count" aria-live="polite"></p>
<p id="archive-none" hidden><button type="reset" form="archive-filters">Show every event</button></p>
<div id="archive-groups">
  <section class="year-group"><details id="ev-x" class="entry" data-chapter="south-florida" data-year="2025" data-type="hospital" data-partner="" data-venue="v"></details></section>
  <section class="year-group">
    <details id="ev-y" class="entry" data-chapter="south-florida" data-year="2026" data-type="hospital" data-partner="" data-venue="v"></details>
    <details id="ev-g" class="entry" data-chapter="groton" data-year="2026" data-type="hospital" data-partner="" data-venue="v"></details>
    <div id="ev-p" class="entry" data-chapter="south-florida" data-year="2026" data-type="hospital" data-partner="" data-venue="v"></div>
  </section>
</div>`;

function setup(url: string) {
  document.body.innerHTML = HTML;
  window.history.replaceState(null, '', url);
  initArchiveFilters(document);
}
afterEach(() => { document.body.innerHTML = ''; window.history.replaceState(null, '', '/'); });

describe('initArchiveFilters', () => {
  it('?year=2025 hides the other entries and updates the live region', () => {
    setup('/archive.html?year=2025');
    expect(document.getElementById('ev-x')!.hidden).toBe(false);
    expect(document.getElementById('ev-y')!.hidden).toBe(true);
    expect(document.getElementById('ev-p')!.hidden).toBe(true);
    expect((document.getElementById('filter-year') as HTMLSelectElement).value).toBe('2025');
    expect(document.getElementById('archive-count')!.textContent).toBe('1 performance shown');
    expect(document.querySelectorAll<HTMLElement>('.year-group')[1].hidden).toBe(true);
    expect(document.querySelector<HTMLElement>('[data-archive-filters]')!.hidden).toBe(false);
  });
  it('?chapter=groton shows only the Groton entry; south-florida shows the others', () => {
    setup('/archive.html?chapter=groton');
    const shown = () => [...document.querySelectorAll<HTMLElement>('.entry')].filter((el) => !el.hidden).map((el) => el.id);
    expect((document.getElementById('filter-chapter') as HTMLSelectElement).value).toBe('groton');
    expect(shown()).toEqual(['ev-g']);
    expect(document.querySelectorAll<HTMLElement>('.year-group')[0].hidden).toBe(true);
    expect(document.getElementById('archive-count')!.textContent).toBe('1 performance shown');
    const sel = document.getElementById('filter-chapter') as HTMLSelectElement;
    sel.value = 'south-florida';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    expect(shown()).toEqual(['ev-x', 'ev-y', 'ev-p']);
    expect(window.location.search).toBe('?chapter=south-florida');
  });
  it('unknown values show everything', () => {
    setup('/archive.html?venue=nope&year=1999&chapter=x');
    expect(document.querySelectorAll('.entry[hidden]').length).toBe(0);
    expect(document.getElementById('archive-count')!.textContent).toBe('4 performances shown');
  });
  it('says so when nothing fits, and its button brings every event back', async () => {
    setup('/archive.html?chapter=groton&year=2025#list');
    const none = document.getElementById('archive-none')!;
    expect(none.hidden).toBe(false);
    const again = none.querySelector('button')!;
    again.focus();
    again.click();
    await new Promise((r) => setTimeout(r, 5));
    expect(none.hidden).toBe(true);
    expect(document.querySelectorAll('.entry[hidden]').length).toBe(0);
    expect(window.location.search + window.location.hash).toBe('#list');
    expect(document.activeElement).toBe(document.getElementById('filter-chapter'));
  });
  it('the Clear button is off until a filter is on', () => {
    setup('/archive.html');
    const clear = document.querySelector('[data-archive-filters] button[type="reset"]')!;
    expect(clear.getAttribute('aria-disabled')).toBe('true');
    const sel = document.getElementById('filter-year') as HTMLSelectElement;
    sel.value = '2026';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    expect(clear.getAttribute('aria-disabled')).toBe('false');
  });
  it('changing a select filters and rewrites the URL', () => {
    setup('/archive.html');
    const sel = document.getElementById('filter-year') as HTMLSelectElement;
    sel.value = '2026';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.getElementById('ev-x')!.hidden).toBe(true);
    expect(window.location.search).toBe('?year=2026');
  });
  it('#ev-x opens details#ev-x', () => {
    window.history.replaceState(null, '', '/archive.html#ev-x');
    document.body.innerHTML = HTML;
    initArchiveFilters(document);
    expect((document.getElementById('ev-x') as HTMLDetailsElement).open).toBe(true);
    expect((document.getElementById('ev-y') as HTMLDetailsElement).open).toBe(false);
  });
  it('a deep link beats a filter that hides its entry, a plain entry with nothing to open too', () => {
    window.history.replaceState(null, '', '/archive.html?chapter=groton#ev-p');
    document.body.innerHTML = HTML;
    initArchiveFilters(document);
    expect(document.getElementById('ev-p')!.hidden).toBe(false);
    expect((document.getElementById('filter-chapter') as HTMLSelectElement).value).toBe('');
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#ev-p');
  });
});

describe('countText (T11a)', () => {
  it('is the count alone, as Leonardo asked', () => {
    expect(countText(0)).toBe('0 performances shown');
    expect(countText(1)).toBe('1 performance shown');
    expect(countText(46)).toBe('46 performances shown');
  });
});

const MIXED = `
<form data-archive-filters hidden>
  <select id="filter-year"><option value="">All</option><option value="2025">2025</option><option value="2026">2026</option></select>
  <select id="filter-type"><option value="">All</option></select>
  <select id="filter-partner"><option value="">All</option></select>
  <select id="filter-venue"><option value="">All</option></select>
</form>
<p id="archive-count" aria-live="polite"></p>
<div id="archive-groups">
  <section class="year-group">
    <details id="ev-a" class="entry" data-year="2026" data-type="t" data-partner="" data-venue="v" data-counted="true"></details>
    <details id="ev-m" class="entry" data-year="2026" data-type="t" data-partner="" data-venue="v" data-counted="false" data-uncounted="mentorship"></details>
  </section>
  <section class="year-group">
    <details id="ev-t" class="entry" data-year="2025" data-type="t" data-partner="" data-venue="v" data-counted="false" data-uncounted="tentative"></details>
  </section>
</div>`;

describe('initArchiveFilters count (T11a)', () => {
  it('leaves out rows that are listed but not performances, or not confirmed', () => {
    document.body.innerHTML = MIXED;
    window.history.replaceState(null, '', '/archive.html');
    initArchiveFilters(document);
    expect(document.getElementById('archive-count')!.textContent).toBe('1 performance shown');
    const sel = document.getElementById('filter-year') as HTMLSelectElement;
    sel.value = '2025';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.getElementById('archive-count')!.textContent).toBe('0 performances shown');
  });
});

describe('initArchiveFilters with a malformed hash (T11b)', () => {
  it('does not throw, and still opens a later valid hash', () => {
    window.history.replaceState(null, '', '/archive.html#%E0%A4%A');
    document.body.innerHTML = HTML;
    expect(() => initArchiveFilters(document)).not.toThrow();
    expect(document.querySelector<HTMLElement>('[data-archive-filters]')!.hidden).toBe(false);
    window.history.replaceState(null, '', '/archive.html#ev-y');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect((document.getElementById('ev-y') as HTMLDetailsElement).open).toBe(true);
  });
});
